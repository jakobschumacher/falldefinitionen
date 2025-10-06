import {
  Document,
  Paragraph,
  TextRun,
  HeadingLevel,
  AlignmentType,
  Table,
  TableRow,
  TableCell,
  WidthType,
  BorderStyle,
  Packer,
  Tab,
  TabStopType,
  TabStopPosition
} from 'docx';
import fs from 'fs';

/**
 * Generates Word documents from Falldefinition objects
 * Mimics the official RKI Falldefinition format
 */
export class WordGenerator {
  constructor() {
    // RKI uses blue color for the disease name heading
    this.rkiBlue = '0070C0';
  }

  /**
   * Generate a Word document from a Falldefinition object
   * @param {Falldefinition} falldefinition - Falldefinition object
   * @param {string} outputPath - Path to save the Word document
   */
  async generateDocument(falldefinition, outputPath) {
    const sections = [];

    // Header with full title
    sections.push(
      new Paragraph({
        text: `Falldefinitionen des RKI 2025: ${falldefinition.metadata.krankheit} (${falldefinition.metadata.erreger})`,
        spacing: { after: 200 }
      })
    );

    // Main disease heading in blue italic
    sections.push(
      new Paragraph({
        children: [
          new TextRun({
            text: `${falldefinition.metadata.krankheit.split('-')[0]}-`,
            italics: true,
            color: this.rkiBlue,
            size: 32,
            bold: true
          }),
          new TextRun({
            text: `Enteritis (${falldefinition.metadata.erreger})`,
            italics: true,
            color: this.rkiBlue,
            size: 32,
            bold: true
          })
        ],
        spacing: { after: 240 }
      })
    );

    // Clinical Picture section
    if (falldefinition.klinischesBild.kriterien.length > 0) {
      sections.push(...this.createClinicalPictureSection(falldefinition.klinischesBild));
    }

    // Laboratory Diagnostics section
    if (falldefinition.labordiagnostik.nachweismethoden.length > 0) {
      sections.push(...this.createLaboratorySection(falldefinition.labordiagnostik));
    }

    // Epidemiology section
    if (falldefinition.epidemiologie.uebertragungswege.length > 0) {
      sections.push(...this.createEpidemiologySection(falldefinition.epidemiologie));
    }

    // Case Categories section
    if (falldefinition.fallkategorien.kategorien.length > 0) {
      sections.push(...this.createCaseCategoriesSection(falldefinition));
    }

    const doc = new Document({
      sections: [
        {
          properties: {},
          children: sections
        }
      ]
    });

    const buffer = await Packer.toBuffer(doc);
    fs.writeFileSync(outputPath, buffer);
  }

  /**
   * Create clinical picture section paragraphs matching RKI style
   * @param {Object} klinischesBild - Clinical picture data
   * @returns {Array} Array of Paragraph objects
   */
  createClinicalPictureSection(klinischesBild) {
    const paragraphs = [];

    // Section heading in blue bold
    paragraphs.push(
      new Paragraph({
        children: [
          new TextRun({
            text: klinischesBild.titel,
            bold: true,
            color: this.rkiBlue,
            size: 24
          })
        ],
        spacing: { before: 240, after: 120 }
      })
    );

    // Introductory text
    paragraphs.push(
      new Paragraph({
        children: [
          new TextRun({
            text: 'Klinisches Bild einer akuten '
          }),
          new TextRun({
            text: 'Campylobacter',
            italics: true
          }),
          new TextRun({
            text: '-Enteritis, definiert als '
          }),
          new TextRun({
            text: 'mindestens eines',
            bold: true
          }),
          new TextRun({
            text: ' der drei folgenden Kriterien:'
          })
        ],
        spacing: { after: 80 }
      })
    );

    // Criteria list with bullet points and triangles
    for (let i = 0; i < klinischesBild.kriterien.length; i++) {
      const kriterium = klinischesBild.kriterien[i];

      paragraphs.push(
        new Paragraph({
          children: [
            new TextRun({
              text: '\t-\t'
            }),
            kriterium.name === 'Durchfall' || kriterium.name === 'Fieber' ?
              new TextRun({
                text: '▶' + kriterium.name + ','
              }) :
              new TextRun({
                text: kriterium.name + ','
              })
          ],
          spacing: { after: 0 }
        })
      );
    }

    // "ODER" statement
    paragraphs.push(
      new Paragraph({
        children: [
          new TextRun({
            text: 'ODER '
          }),
          new TextRun({
            text: '▶',
          }),
          new TextRun({
            text: ' krankheitsbedingter Tod.'
          })
        ],
        spacing: { before: 80, after: 240 }
      })
    );

    return paragraphs;
  }

  /**
   * Create laboratory diagnostics section matching RKI style
   * @param {Object} labordiagnostik - Laboratory diagnostics data
   * @returns {Array} Array of Paragraph objects
   */
  createLaboratorySection(labordiagnostik) {
    const paragraphs = [];

    // Section heading in blue bold
    paragraphs.push(
      new Paragraph({
        children: [
          new TextRun({
            text: labordiagnostik.titel,
            bold: true,
            color: this.rkiBlue,
            size: 24
          })
        ],
        spacing: { before: 240, after: 120 }
      })
    );

    // Introductory text
    paragraphs.push(
      new Paragraph({
        children: [
          new TextRun({
            text: 'Positiver Befund mit '
          }),
          new TextRun({
            text: 'mindestens einer',
            bold: true
          }),
          new TextRun({
            text: ' der drei folgenden Methoden:'
          })
        ],
        spacing: { after: 80 }
      })
    );

    // [direkter Erregernachweis:]
    paragraphs.push(
      new Paragraph({
        children: [
          new TextRun({
            text: '[direkter Erregernachweis:]',
            bold: true
          })
        ],
        spacing: { after: 40 }
      })
    );

    // Detection methods list
    for (const methode of labordiagnostik.nachweismethoden) {
      paragraphs.push(
        new Paragraph({
          children: [
            new TextRun({
              text: '\t-\t'
            }),
            new TextRun({
              text: methode.name.includes('Nukleinsäure') ?
                `▶${methode.name} (z.B. mittels PCR),` :
                `${methode.name} (z.B. mittels ELISA),`
            })
          ],
          spacing: { after: 0 }
        })
      );
    }

    // Zusatzinformation section
    if (labordiagnostik.zusatzinformationen) {
      paragraphs.push(
        new Paragraph({
          children: [
            new TextRun({
              text: 'Zusatzinformation',
              bold: true,
              underline: {}
            })
          ],
          spacing: { before: 120, after: 40 }
        })
      );

      const lines = labordiagnostik.zusatzinformationen.split('\n');
      for (const line of lines) {
        if (line.trim()) {
          paragraphs.push(
            new Paragraph({
              children: [
                new TextRun({
                  text: line.trim().startsWith('-') ? '\t' + line.trim() : line.trim()
                })
              ],
              spacing: { after: 0 }
            })
          );
        }
      }
    }

    paragraphs.push(
      new Paragraph({
        text: '',
        spacing: { after: 240 }
      })
    );

    return paragraphs;
  }

  /**
   * Create epidemiology section matching RKI style
   * @param {Object} epidemiologie - Epidemiology data
   * @returns {Array} Array of Paragraph objects
   */
  createEpidemiologySection(epidemiologie) {
    const paragraphs = [];

    // Section heading in blue bold
    paragraphs.push(
      new Paragraph({
        children: [
          new TextRun({
            text: epidemiologie.titel,
            bold: true,
            color: this.rkiBlue,
            size: 24
          })
        ],
        spacing: { before: 240, after: 120 }
      })
    );

    // Introductory text
    paragraphs.push(
      new Paragraph({
        children: [
          new TextRun({
            text: 'Epidemiologische Bestätigung, definiert als '
          }),
          new TextRun({
            text: 'mindestens einer',
            bold: true
          }),
          new TextRun({
            text: ' der vier folgenden Nachweise unter Berücksichtigung der Inkubationszeit:'
          })
        ],
        spacing: { after: 120 }
      })
    );

    // Main epidemiological link bullet
    paragraphs.push(
      new Paragraph({
        children: [
          new TextRun({
            text: '•\tepidemiologischer Zusammenhang mit einer labordiagnostisch nachgewiesenen Infektion beim Menschen durch'
          })
        ],
        spacing: { after: 40 }
      })
    );

    // Sub-items with indentation
    paragraphs.push(
      new Paragraph({
        children: [
          new TextRun({
            text: '\t\t-\tMensch-zu-Mensch-Übertragung ODER'
          })
        ],
        spacing: { after: 0 }
      }),
      new Paragraph({
        children: [
          new TextRun({
            text: '\t\t-\tgemeinsame Expositionsquelle (z.B. '
          }),
          new TextRun({
            text: '▶',
          }),
          new TextRun({
            text: 'Badegewässer und Wasser aus Bädern, '
          }),
          new TextRun({
            text: '▶',
          }),
          new TextRun({
            text: 'Tierkontakt, '
          }),
          new TextRun({
            text: '▶',
          }),
          new TextRun({
            text: 'Lebensmittel),'
          })
        ],
        spacing: { after: 40 }
      })
    );

    // Additional epidemiological criteria
    paragraphs.push(
      new Paragraph({
        children: [
          new TextRun({
            text: '•\tBaden in einem labordiagnostisch nachgewiesenen kontaminierten Gewässer oder Schwimm- oder Badebecken,'
          })
        ],
        spacing: { after: 40 }
      }),
      new Paragraph({
        children: [
          new TextRun({
            text: '•\t'
          }),
          new TextRun({
            text: '▶',
          }),
          new TextRun({
            text: 'Kontakt mit einem labordiagnostisch nachgewiesenen infizierten Tier oder seinen Ausscheidungen oder Verzehr seiner Produkte (z.B. Rohmilch, Fleisch),'
          })
        ],
        spacing: { after: 40 }
      }),
      new Paragraph({
        children: [
          new TextRun({
            text: '•\tVerzehr eines Lebensmittels (inkl. Trinkwasser), in dessen Resten '
          }),
          new TextRun({
            text: 'Campylobacter',
            italics: true
          }),
          new TextRun({
            text: ' spp. labordiagnostisch nachgewiesen wurde.'
          })
        ],
        spacing: { after: 120 }
      })
    );

    // Incubation period
    if (epidemiologie.inkubationszeit) {
      paragraphs.push(
        new Paragraph({
          children: [
            new TextRun({
              text: 'Inkubationszeit 1 - 10 Tage, gewöhnlich 2 - 5 Tage.'
            })
          ],
          spacing: { after: 240 }
        })
      );
    }

    return paragraphs;
  }

  /**
   * Create case categories section with table
   * @param {Falldefinition} falldefinition - Falldefinition object
   * @returns {Array} Array of Paragraph and Table objects
   */
  createCaseCategoriesSection(falldefinition) {
    const elements = [];

    elements.push(
      new Paragraph({
        text: 'Fallkategorien und Übermittlungsdefinition',
        heading: HeadingLevel.HEADING_1,
        spacing: { before: 240, after: 120 }
      })
    );

    // Create table for case categories
    const tableRows = [];

    // Header row
    tableRows.push(
      new TableRow({
        children: [
          new TableCell({
            children: [new Paragraph({ text: 'Kategorie', bold: true })],
            width: { size: 15, type: WidthType.PERCENTAGE }
          }),
          new TableCell({
            children: [new Paragraph({ text: 'Klinisches Bild', bold: true })],
            width: { size: 25, type: WidthType.PERCENTAGE }
          }),
          new TableCell({
            children: [new Paragraph({ text: 'Labordiagnostik', bold: true })],
            width: { size: 25, type: WidthType.PERCENTAGE }
          }),
          new TableCell({
            children: [new Paragraph({ text: 'Epidemiologie', bold: true })],
            width: { size: 25, type: WidthType.PERCENTAGE }
          }),
          new TableCell({
            children: [new Paragraph({ text: 'Übermittlung', bold: true })],
            width: { size: 10, type: WidthType.PERCENTAGE }
          })
        ]
      })
    );

    // Data rows
    for (const kategorie of falldefinition.fallkategorien.kategorien) {
      const bedingungen = kategorie.bedingungen;

      const klinischText = this.getBedingungText(bedingungen, 'Klinisches Bild');
      const laborText = this.getBedingungText(bedingungen, 'Labordiagnostischer Nachweis');
      const epiText = this.getBedingungText(bedingungen, 'Epidemiologische Bestätigung');

      tableRows.push(
        new TableRow({
          children: [
            new TableCell({
              children: [new Paragraph({ text: kategorie.ergebnis.kategorie || '' })]
            }),
            new TableCell({
              children: [new Paragraph({ text: klinischText })]
            }),
            new TableCell({
              children: [new Paragraph({ text: laborText })]
            }),
            new TableCell({
              children: [new Paragraph({ text: epiText })]
            }),
            new TableCell({
              children: [new Paragraph({ text: kategorie.ergebnis.uebermitteln ? 'Ja' : 'Nein' })]
            })
          ]
        })
      );
    }

    const table = new Table({
      rows: tableRows,
      width: {
        size: 100,
        type: WidthType.PERCENTAGE
      }
    });

    elements.push(table);

    // Referenzdefinition section
    if (falldefinition.referenzdefinition.kategorien.length > 0) {
      elements.push(
        new Paragraph({
          text: '',
          spacing: { after: 240 }
        }),
        new Paragraph({
          text: 'Referenzdefinition',
          heading: HeadingLevel.HEADING_2,
          spacing: { before: 240, after: 120 }
        }),
        new Paragraph({
          text: `Die Referenzdefinition umfasst die Fallkategorien: ${falldefinition.referenzdefinition.kategorien
            .map(k => k.ergebnis.kategorie)
            .join(', ')}`,
          spacing: { after: 120 }
        })
      );
    }

    return elements;
  }

  /**
   * Get condition text from bedingungen array
   * @param {Array} bedingungen - Array of conditions
   * @param {string} label - Label to find
   * @returns {string} Condition text
   */
  getBedingungText(bedingungen, label) {
    const bedingung = bedingungen.find(b => b.label === label);
    if (!bedingung) return '-';

    const wert = bedingung.wert;
    if (wert === 'true') return 'Erfüllt';
    if (wert === 'false') return 'Nicht erfüllt';
    if (wert === '-' || wert === '') return '-';
    return wert;
  }
}

export default WordGenerator;
