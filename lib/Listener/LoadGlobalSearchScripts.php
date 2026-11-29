<?php
declare(strict_types=1);

namespace OCA\SearchLocation\Listener;

use OCA\SearchLocation\AppInfo\Application;
use OCP\AppFramework\Http\Events\BeforeTemplateRenderedEvent;
use OCP\EventDispatcher\Event;
use OCP\EventDispatcher\IEventListener;
use OCP\Util;

/** @template-implements IEventListener<BeforeTemplateRenderedEvent> */
class LoadGlobalSearchScripts implements IEventListener {
    public function handle(Event $event): void {
        if (!$event instanceof BeforeTemplateRenderedEvent || !$event->isLoggedIn()) {
            return;
        }

        // Defer until core has mounted global search. The bundle scopes its
        // integration to the Files section and never reads private Vue state.
        Util::addInitScript(Application::APP_ID, Application::APP_ID . '-global-search');
        Util::addStyle(Application::APP_ID, Application::APP_ID . '-global-search');
    }
}
