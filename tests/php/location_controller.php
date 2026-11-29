<?php
declare(strict_types=1);

namespace OCP\AppFramework\Http {
    class Http { public const STATUS_NOT_FOUND = 404; }
    class Response {
        public function __construct(private int $status = 200) {}
        public function getStatus(): int { return $this->status; }
    }
    class NotFoundResponse extends Response {
        public function __construct() { parent::__construct(404); }
    }
    class RedirectResponse extends Response {
        public function __construct(private string $url) { parent::__construct(303); }
        public function getRedirectURL(): string { return $this->url; }
    }
}

namespace OCP\AppFramework\Http\Attribute {
    #[\Attribute] class NoAdminRequired {}
    #[\Attribute] class NoCSRFRequired {}
}

namespace OCP\AppFramework {
    class Controller { public function __construct($appName, $request) {} }
}

namespace OCP\Files {
    interface IRootFolder { public function getUserFolder($uid); }
    class NotFoundException extends \Exception {}
}

namespace OCP {
    interface IRequest {}
    interface IUserSession { public function getUser(); }
    interface IURLGenerator { public function linkToRoute(string $name, array $args = []): string; }
}

namespace OCA\SearchLocation\AppInfo {
    // Minimal app constant for this isolated controller harness. The real
    // bootstrap class is linted separately and is not needed for this unit test.
    class Application { public const APP_ID = 'searchlocation_nc_app'; }
}

namespace SearchLocation\Tests {
    use OCA\SearchLocation\Controller\LocationController;
    use OCP\AppFramework\Http\NotFoundResponse;
    use OCP\AppFramework\Http\RedirectResponse;
    use OCP\Files\IRootFolder;
    use OCP\IRequest;
    use OCP\IURLGenerator;
    use OCP\IUserSession;

    require dirname(__DIR__, 2) . '/lib/Controller/LocationController.php';

    final class Node {
        public function __construct(private int $id, private string $path, private ?Node $parent) {}
        public function getId(): int { return $this->id; }
        public function getPath(): string { return $this->path; }
        public function getParent(): ?Node { return $this->parent; }
    }

    final class UserFolder {
        public array $requestedIds = [];
        public function __construct(private array $nodes) {}
        public function getPath(): string { return '/alice/files'; }
        public function getFirstNodeById(int $id): ?Node {
            $this->requestedIds[] = $id;
            return $this->nodes[$id] ?? null;
        }
        public function getRelativePath(string $path): ?string {
            $prefix = $this->getPath();
            if ($path === $prefix) { return ''; }
            return str_starts_with($path, $prefix . '/') ? substr($path, strlen($prefix)) : null;
        }
    }

    final class Root implements IRootFolder {
        public function __construct(private UserFolder $folder) {}
        public function getUserFolder($uid): UserFolder {
            \assert($uid === 'alice');
            return $this->folder;
        }
    }

    final class User { public function getUID(): string { return 'alice'; } }
    final class Session implements IUserSession {
        public function __construct(private ?User $user) {}
        public function getUser(): ?User { return $this->user; }
    }
    final class Request implements IRequest {}
    final class Urls implements IURLGenerator {
        public array $calls = [];
        public function linkToRoute(string $name, array $args = []): string {
            $this->calls[] = [$name, $args];
            return '/index.php/apps/files/' . $args['view'] . '/' . $args['fileid'] . '?' . http_build_query(['dir' => $args['dir']]);
        }
    }

    function controller(UserFolder $folder, ?User $user, Urls $urls): LocationController {
        return new LocationController(new Request(), new Root($folder), new Session($user), $urls);
    }
    function check(bool $condition, string $message): void {
        if (!$condition) { throw new \RuntimeException($message); }
        echo "PASS: $message\n";
    }
    function fixture(): array {
        $root = new Node(1, '/alice/files', null);
        $projects = new Node(10, '/alice/files/Projects', $root);
        $nested = new Node(20, '/alice/files/Projects/A & B', $projects);
        $file = new Node(123, '/alice/files/Projects/A & B/Contract.pdf', $nested);
        $rootFile = new Node(456, '/alice/files/Read me.txt', $root);
        $outsideParent = new Node(998, '/other/files', null);
        $outside = new Node(999, '/other/files/Secret.txt', $outsideParent);
        return [new UserFolder([1 => $root, 10 => $projects, 123 => $file, 456 => $rootFile, 999 => $outside]), new Urls()];
    }

    [$folder, $urls] = fixture();
    $response = controller($folder, new User(), $urls)->show('123');
    check($response instanceof RedirectResponse, 'nested file returns a redirect');
    check($urls->calls === [['files.view.indexViewFileid', ['view' => 'files', 'fileid' => 123, 'dir' => '/Projects/A & B']]], 'nested file uses exact parent path and file ID');
    check(!str_contains($response->getRedirectURL(), 'openfile') && !str_contains($response->getRedirectURL(), 'opendetails'), 'redirect never opens viewer or sidebar');
    check($response->getRedirectURL() === '/index.php/apps/files/files/123?dir=%2FProjects%2FA+%26+B', 'redirect URL preserves special characters through URL generator');

    [$folder, $urls] = fixture();
    controller($folder, new User(), $urls)->show('10');
    check($urls->calls[0][1]['dir'] === '/', 'folder result resolves its parent, not its own path');
    $response = controller($folder, new User(), $urls)->show('456');
    check($urls->calls[1][1]['dir'] === '/', 'root-level file normalizes empty parent path to slash');

    foreach (['0', '-1', '1.5', 'abc', '../123', '999999999999999999999999999'] as $invalid) {
        [$folder, $urls] = fixture();
        $response = controller($folder, new User(), $urls)->show($invalid);
        check($response instanceof NotFoundResponse && $response->getStatus() === 404, "invalid file ID $invalid returns 404");
        check($folder->requestedIds === [] && $urls->calls === [], "invalid file ID $invalid performs no lookup or redirect");
    }

    [$folder, $urls] = fixture();
    check(controller($folder, null, $urls)->show('123') instanceof NotFoundResponse, 'missing user returns 404');
    check(controller($folder, new User(), $urls)->show('777') instanceof NotFoundResponse, 'unavailable node returns 404');
    check(controller($folder, new User(), $urls)->show('1') instanceof NotFoundResponse, 'user root has no containing folder and returns 404');
    check(controller($folder, new User(), $urls)->show('999') instanceof NotFoundResponse, 'node outside current user root returns 404');
}
