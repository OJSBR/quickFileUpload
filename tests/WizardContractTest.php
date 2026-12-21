<?php

/**
 * @file plugins/generic/quickFileUpload/tests/WizardContractTest.php
 *
 * Copyright (c) 2026 OJSBR (https://ojsbr.com)
 * Distributed under the GNU GPL v3. For full terms see the file docs/COPYING.
 *
 * @class WizardContractTest
 *
 * @brief What the plugin relies on in the core of the running application (OJS
 *        or OMP): the id, the steps, the button and the events of the upload
 *        wizard, and the galley form of OJS. A change in any of them would make
 *        the plugin silently stop working, so it is checked here.
 */

namespace APP\plugins\generic\quickFileUpload\tests;

use APP\plugins\generic\quickFileUpload\QuickFileUploadPlugin;
use PHPUnit\Framework\Attributes\CoversClass;
use PKP\tests\PKPTestCase;

#[CoversClass(QuickFileUploadPlugin::class)]
class WizardContractTest extends PKPTestCase
{
    protected function coreRoot(): string
    {
        return dirname(__DIR__, 4);
    }

    protected function read(string $path): string
    {
        $file = $this->coreRoot() . '/' . $path;
        $this->assertFileExists($file);
        return (string) file_get_contents($file);
    }

    public function testTheWizardHasTheIdAndTheThreeStepsTheScriptExpects(): void
    {
        $template = $this->read('lib/pkp/templates/controllers/wizard/fileUpload/fileUploadWizard.tpl');
        $this->assertStringContainsString('fileUploadWizard', $template);
        $this->assertSame(3, preg_match_all('/<li><a href=/', $template), 'The wizard no longer has three steps.');
        $this->assertStringContainsString('$.pkp.controllers.wizard.fileUpload.FileUploadWizardHandler', $template);
    }

    public function testTheContinueButtonAndTheCheckThatEnablesIt(): void
    {
        $wizard = $this->read('lib/pkp/js/controllers/wizard/WizardHandler.js');
        $this->assertStringContainsString('<button id="continueButton"', $wizard);
        $this->assertStringContainsString("attr('disabled', 'disabled')", $wizard);
        $this->assertStringContainsString('$wizard.after($wizardButtons)', $wizard);
    }

    public function testTheUploadFormPublishesTheUploadedFile(): void
    {
        $form = $this->read('lib/pkp/js/controllers/wizard/fileUpload/form/FileUploadFormHandler.js');
        $this->assertStringContainsString("this.trigger('fileUploaded', jsonData.uploadedFile)", $form);
        $handler = $this->read('lib/pkp/js/classes/Handler.js');
        // The event reaches the wizard through the parent of the form, where the script listens.
        $this->assertStringContainsString('$handledElement.parent().trigger(eventName, opt_data)', $handler);
    }

    public function testTheWizardAsksAboutRevisionsWithTheFormTheScriptLooksFor(): void
    {
        $script = $this->read('lib/pkp/js/controllers/wizard/fileUpload/FileUploadWizardHandler.js');
        $this->assertStringContainsString('#uploadConfirmationForm', $script);
    }

    public function testTheDetailsStepNamesTheFieldsThatStopTheScript(): void
    {
        $metadata = $this->read('lib/pkp/templates/controllers/wizard/fileUpload/form/submissionFileMetadataForm.tpl');
        foreach (['id="artworkCaption"', 'id="description"', 'id="creator"', 'dependentFilesGridDiv'] as $field) {
            $this->assertStringContainsString($field, $metadata);
        }
    }

    public function testTheGalleyFormLetsTheHookSetTheLanguageBeforeTheTemplate(): void
    {
        $galleyForm = $this->coreRoot() . '/controllers/grid/articleGalleys/form/ArticleGalleyForm.php';
        if (!is_file($galleyForm)) {
            $this->markTestSkipped('No galley form in this application (OMP).');
        }
        $form = (string) file_get_contents($galleyForm);
        $this->assertMatchesRegularExpression('/public \$_submission\b/', $form);
        $this->assertMatchesRegularExpression('/public \$_publication\b/', $form);
        $template = $this->read('templates/controllers/grid/articleGalleys/form/articleGalleyForm.tpl');
        $this->assertStringContainsString('selected=$locale|default:$formLocale', $template);
        // Form::fetch runs the display hook before it assigns the data of the form.
        $core = $this->read('lib/pkp/classes/form/Form.php');
        $hook = strpos($core, "'::display'");
        $assign = preg_match('/\$templateMgr->assign\(array_merge\(\s*\$this->_data/', $core, $m, PREG_OFFSET_CAPTURE) ? $m[0][1] : false;
        $this->assertNotFalse($hook);
        $this->assertNotFalse($assign);
        $this->assertLessThan($assign, $hook);
    }
}
