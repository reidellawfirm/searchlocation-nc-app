<?php
declare(strict_types=1);

namespace OCA\SearchLocation\Controller;

use OCA\SearchLocation\AppInfo\Application;
use OCP\AppFramework\Controller;
use OCP\AppFramework\Http\Attribute\NoAdminRequired;
use OCP\AppFramework\Http\Attribute\NoCSRFRequired;
use OCP\AppFramework\Http\NotFoundResponse;
use OCP\AppFramework\Http\RedirectResponse;
use OCP\AppFramework\Http\Response;
use OCP\Files\IRootFolder;
use OCP\Files\NotFoundException;
use OCP\IRequest;
use OCP\IURLGenerator;
use OCP\IUserSession;

class LocationController extends Controller {
    public function __construct(
        IRequest $request,
        private IRootFolder $rootFolder,
        private IUserSession $userSession,
        private IURLGenerator $urlGenerator,
    ) {
        parent::__construct(Application::APP_ID, $request);
    }

    /**
     * Resolve the current user's node and reveal it in its containing folder.
     * Deliberately do not pass openfile: Files highlights fileid without
     * launching the viewer when that query parameter is absent.
     */
    #[NoAdminRequired]
    #[NoCSRFRequired]
    public function show(string $fileId): Response {
        if (!ctype_digit($fileId)
            || filter_var($fileId, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]) === false
        ) {
            return new NotFoundResponse();
        }

        $user = $this->userSession->getUser();
        if ($user === null) {
            return new NotFoundResponse();
        }

        $userFolder = $this->rootFolder->getUserFolder($user->getUID());
        $node = $userFolder->getFirstNodeById((int)$fileId);
        if ($node === null) {
            return new NotFoundResponse();
        }

        // A folder's location is its parent too; do not enter the folder.
        // The user's root has no parent within the Files view.
        if ($node->getPath() === $userFolder->getPath()) {
            return new NotFoundResponse();
        }

        try {
            $parent = $node->getParent();
        } catch (NotFoundException) {
            return new NotFoundResponse();
        }

        $directory = $userFolder->getRelativePath($parent->getPath());
        if ($directory === null) {
            return new NotFoundResponse();
        }

        return new RedirectResponse($this->urlGenerator->linkToRoute(
            'files.view.indexViewFileid',
            [
                'view' => 'files',
                'fileid' => $node->getId(),
                'dir' => $directory === '' ? '/' : $directory,
            ],
        ));
    }
}
