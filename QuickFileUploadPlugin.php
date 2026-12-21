<?php

/**
 * @file plugins/generic/quickFileUpload/QuickFileUploadPlugin.php
 *
 * Copyright (c) 2026 OJSBR (https://ojsbr.com)
 * Distributed under the GNU GPL v3. For full terms see the file docs/COPYING.
 *
 * @class QuickFileUploadPlugin
 *
 * @brief Makes the upload of a file in the workflow a single step and presets the
 *        language of a new galley.
 *
 * 1. The "Upload File" window of the workflow is a wizard of three steps: upload,
 *    review details and confirm. After the file is uploaded the editor has to press
 *    "Continue", "Continue" and "Complete". The plugin presses those buttons of the
 *    core itself as soon as each step is ready, so the window closes with the file in
 *    the list. It stops, and leaves the wizard as it is, whenever there is something
 *    to decide: the core asks whether the file is a revision of another one, or the
 *    details step has more than the file name (artwork, supplementary or dependent
 *    files). A box in the window keeps the wizard step by step for whoever prefers it.
 * 2. A new galley gets the primary language of the article selected in its language
 *    field, instead of the language of the interface of the user. It can be changed.
 *
 * Nothing in the core is replaced: a script on the backend pages and the display hook
 * of the galley form. Works in OJS and OMP 3.5 (the galley language applies to OJS,
 * where galleys have a language).
 */

namespace APP\plugins\generic\quickFileUpload;

use APP\core\Application;
use APP\template\TemplateManager;
use PKP\form\Form;
use PKP\plugins\GenericPlugin;
use PKP\plugins\Hook;

class QuickFileUploadPlugin extends GenericPlugin
{
    /**
     * Registers the plugin and, when it is enabled, its hooks.
     *
     * @param string $category
     * @param string $path
     * @param ?int $mainContextId
     */
    public function register($category, $path, $mainContextId = null): bool
    {
        $success = parent::register($category, $path, $mainContextId);
        if (Application::isUnderMaintenance()) {
            return $success;
        }
        if ($success && $this->getEnabled($mainContextId)) {
            Hook::add('TemplateManager::display', $this->addAssets(...));
            Hook::add('articlegalleyform::display', $this->presetGalleyLocale(...));
        }
        return $success;
    }

    /**
     * The name of the plugin in the list of plugins.
     */
    public function getDisplayName(): string
    {
        return __('plugins.generic.quickFileUpload.displayName');
    }

    /**
     * The description of the plugin in the list of plugins.
     */
    public function getDescription(): string
    {
        return __('plugins.generic.quickFileUpload.description');
    }

    /**
     * Loads the script and the style of the plugin on the backend pages of a journal or
     * press, where the upload window is opened.
     *
     * @param array $args [$templateMgr, &$template]
     */
    public function addAssets(string $hookName, array $args): bool
    {
        $templateMgr = $args[0];
        if (!$templateMgr instanceof TemplateManager) {
            return Hook::CONTINUE;
        }
        $request = Application::get()->getRequest();
        if (!$request->getContext() || !$request->getUser()) {
            return Hook::CONTINUE;
        }

        $data = json_encode([
            'i18n' => [
                'reviewDetails' => __('plugins.generic.quickFileUpload.reviewDetails'),
            ],
        ], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG | JSON_HEX_AMP);

        $baseUrl = $request->getBaseUrl() . '/' . $this->getPluginPath();
        $templateMgr->addStyleSheet('quickFileUpload', $baseUrl . '/styles/quickFileUpload.css' . $this->assetQuery('styles/quickFileUpload.css'), ['contexts' => ['backend']]);
        $templateMgr->addJavaScript('quickFileUploadData', 'window.quickFileUpload = ' . $data . ';', ['inline' => true, 'contexts' => ['backend'], 'priority' => TemplateManager::STYLE_SEQUENCE_LATE]);
        $templateMgr->addJavaScript('quickFileUpload', $baseUrl . '/js/quickFileUpload.js' . $this->assetQuery('js/quickFileUpload.js'), ['contexts' => ['backend'], 'priority' => TemplateManager::STYLE_SEQUENCE_LAST]);

        return Hook::CONTINUE;
    }

    /**
     * Selects the primary language of the article in the language field of a new galley.
     * A galley being edited, or a form sent back with errors, keeps its own value.
     *
     * @param array $args [$form, &$output]
     */
    public function presetGalleyLocale(string $hookName, array $args): bool
    {
        $form = $args[0] ?? null;
        if (!$form instanceof Form || (string) $form->getData('locale') !== '') {
            return Hook::CONTINUE;
        }
        $locale = $this->articleLocale($form);
        if ($locale !== '') {
            $form->setData('locale', $locale);
        }
        return Hook::CONTINUE;
    }

    /**
     * The primary language of the article of a galley form: the language of the
     * publication, or of the submission when the publication has none.
     */
    public function articleLocale(Form $form): string
    {
        // The galley form keeps its publication and submission in public properties
        // without getters.
        $publication = property_exists($form, '_publication') ? $form->_publication : null;
        $submission = property_exists($form, '_submission') ? $form->_submission : null;
        foreach ([$publication, $submission] as $object) {
            if (is_object($object) && method_exists($object, 'getData')) {
                $locale = (string) $object->getData('locale');
                if ($locale !== '') {
                    return $locale;
                }
            }
        }
        return '';
    }

    /**
     * The query string of a file of the plugin: its version and the time of the file, so that
     * browsers load the file again after an update, even within the same version.
     */
    protected function assetQuery(string $file): string
    {
        $version = $this->getCurrentVersion();
        $path = __DIR__ . '/' . $file;
        $time = is_file($path) ? filemtime($path) : false;
        return '?v=' . rawurlencode(($version ? $version->getVersionString() : '0') . ($time ? '-' . $time : ''));
    }
}

if (!PKP_STRICT_MODE) {
    class_alias('\APP\plugins\generic\quickFileUpload\QuickFileUploadPlugin', '\QuickFileUploadPlugin');
}
