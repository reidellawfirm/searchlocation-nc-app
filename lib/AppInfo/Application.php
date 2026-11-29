<?php
declare(strict_types=1);

namespace OCA\SearchLocation\AppInfo;

use OCA\Files\Event\LoadAdditionalScriptsEvent;
use OCA\SearchLocation\Listener\LoadFilesScripts;
use OCA\SearchLocation\Listener\LoadGlobalSearchScripts;
use OCP\AppFramework\App;
use OCP\AppFramework\Bootstrap\IBootContext;
use OCP\AppFramework\Bootstrap\IBootstrap;
use OCP\AppFramework\Bootstrap\IRegistrationContext;
use OCP\AppFramework\Http\Events\BeforeTemplateRenderedEvent;

class Application extends App implements IBootstrap {
    public const APP_ID = 'searchlocation_nc_app';

    public function __construct() {
        parent::__construct(self::APP_ID);
    }

    public function register(IRegistrationContext $context): void {
        $context->registerEventListener(
            BeforeTemplateRenderedEvent::class,
            LoadGlobalSearchScripts::class,
        );
        $context->registerEventListener(
            LoadAdditionalScriptsEvent::class,
            LoadFilesScripts::class,
        );
    }

    public function boot(IBootContext $context): void {}
}
