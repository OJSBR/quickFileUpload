<?php

/**
 * @file plugins/generic/quickFileUpload/tests/GalleyLocaleTest.php
 *
 * Copyright (c) 2026 OJSBR (https://ojsbr.com)
 * Distributed under the GNU GPL v3. For full terms see the file docs/COPYING.
 *
 * @class GalleyLocaleTest
 *
 * @brief The language preset in the form of a new galley: the language of the
 *        publication, else of the submission; a galley that already has a
 *        language (edited, or sent back with errors) keeps it.
 */

namespace APP\plugins\generic\quickFileUpload\tests;

use APP\plugins\generic\quickFileUpload\QuickFileUploadPlugin;
use PHPUnit\Framework\Attributes\CoversClass;
use PKP\form\Form;
use PKP\tests\PKPTestCase;

#[CoversClass(QuickFileUploadPlugin::class)]
class GalleyLocaleTest extends PKPTestCase
{
    /** An object with getData('locale'), as a publication or a submission. */
    protected function withLocale(?string $locale): object
    {
        return new class ($locale) {
            public function __construct(private ?string $locale)
            {
            }

            public function getData(string $key): mixed
            {
                return $key === 'locale' ? $this->locale : null;
            }
        };
    }

    /** A form shaped like the galley form of OJS. */
    protected function galleyForm(?object $submission, ?object $publication, ?string $current = null): Form
    {
        $form = new class () extends Form {
            public $_submission = null;
            public $_publication = null;
        };
        $form->_submission = $submission;
        $form->_publication = $publication;
        if ($current !== null) {
            $form->setData('locale', $current);
        }
        return $form;
    }

    protected function preset(Form $form): ?string
    {
        $output = '';
        (new QuickFileUploadPlugin())->presetGalleyLocale('articlegalleyform::display', [$form, &$output]);
        return $form->getData('locale');
    }

    public function testANewGalleyGetsTheLanguageOfTheSubmission(): void
    {
        $this->assertSame('fr_CA', $this->preset($this->galleyForm($this->withLocale('fr_CA'), $this->withLocale(null))));
    }

    public function testTheLanguageOfThePublicationComesFirst(): void
    {
        $this->assertSame('es', $this->preset($this->galleyForm($this->withLocale('fr_CA'), $this->withLocale('es'))));
    }

    public function testAGalleyWithALanguageKeepsIt(): void
    {
        $this->assertSame('en', $this->preset($this->galleyForm($this->withLocale('fr_CA'), null, 'en')));
    }

    public function testNothingIsSetWithoutTheLanguageOfTheArticle(): void
    {
        $this->assertNull($this->preset($this->galleyForm(null, null)));
    }
}
