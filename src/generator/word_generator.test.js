import { describe, it } from 'node:test';
import assert from 'node:assert';
import { WordGenerator } from './word_generator.js';
import { Falldefinition } from '../models/falldefinition.js';
import { DmnParser } from '../parser/dmn_parser.js';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '../..');

describe('WordGenerator', () => {
  it('should generate Word document', async () => {
    const parser = new DmnParser();
    const dmnFile = path.join(projectRoot, 'campylobacter_classification.dmn');
    const dmnData = await parser.parseDmnFile(dmnFile);

    const falldefinition = Falldefinition.fromDmnData(dmnData);
    falldefinition.enrichMetadata({
      stand: '01.09.2023',
      icd10: 'A04.5'
    });

    const generator = new WordGenerator();
    const outputPath = path.join(projectRoot, 'test_output.docx');

    await generator.generateDocument(falldefinition, outputPath);

    assert.ok(fs.existsSync(outputPath), 'Word document should be created');

    // Cleanup
    fs.unlinkSync(outputPath);
  });

  it('should create clinical picture section', () => {
    const generator = new WordGenerator();

    const klinischesBild = {
      titel: 'Klinisches Bild',
      kriterien: [
        {
          name: 'Bauchschmerzen',
          description: 'Abdominelle Schmerzen'
        },
        {
          name: 'Durchfall',
          description: 'Mindestens 3 ungeformte Stühle in 24 Stunden'
        }
      ],
      zusatzinformationen: 'Test info'
    };

    const paragraphs = generator.createClinicalPictureSection(klinischesBild);

    assert.ok(Array.isArray(paragraphs), 'Should return array');
    assert.ok(paragraphs.length > 0, 'Should have paragraphs');
  });

  it('should create laboratory section', () => {
    const generator = new WordGenerator();

    const labordiagnostik = {
      titel: 'Labordiagnostischer Nachweis',
      nachweismethoden: [
        {
          name: 'PCR',
          description: 'Nukleinsäurenachweis'
        },
        {
          name: 'Kultur',
          description: 'Erregerisolierung'
        }
      ],
      zusatzinformationen: 'Test info'
    };

    const paragraphs = generator.createLaboratorySection(labordiagnostik);

    assert.ok(Array.isArray(paragraphs), 'Should return array');
    assert.ok(paragraphs.length > 0, 'Should have paragraphs');
  });

  it('should create epidemiology section', () => {
    const generator = new WordGenerator();

    const epidemiologie = {
      titel: 'Epidemiologische Bestätigung',
      inkubationszeit: '1-10 Tage',
      uebertragungswege: [
        {
          name: 'Mensch-zu-Mensch',
          description: 'Direkte Übertragung'
        }
      ],
      zusatzinformationen: ''
    };

    const paragraphs = generator.createEpidemiologySection(epidemiologie);

    assert.ok(Array.isArray(paragraphs), 'Should return array');
    assert.ok(paragraphs.length > 0, 'Should have paragraphs');
  });
});
