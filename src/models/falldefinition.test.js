import { describe, it } from 'node:test';
import assert from 'node:assert';
import { Falldefinition } from './falldefinition.js';
import { DmnParser } from '../parser/dmn_parser.js';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '../..');

describe('Falldefinition', () => {
  it('should create Falldefinition from DMN data', async () => {
    const parser = new DmnParser();
    const dmnFile = path.join(projectRoot, 'campylobacter_classification.dmn');
    const dmnData = await parser.parseDmnFile(dmnFile);

    const falldefinition = Falldefinition.fromDmnData(dmnData);

    assert.ok(falldefinition, 'Falldefinition should be created');
    assert.ok(falldefinition.metadata, 'Should have metadata');
    assert.ok(falldefinition.klinischesBild, 'Should have klinischesBild');
    assert.ok(falldefinition.labordiagnostik, 'Should have labordiagnostik');
    assert.ok(falldefinition.epidemiologie, 'Should have epidemiologie');
  });

  it('should map clinical picture correctly', async () => {
    const parser = new DmnParser();
    const dmnFile = path.join(projectRoot, 'campylobacter_classification.dmn');
    const dmnData = await parser.parseDmnFile(dmnFile);

    const falldefinition = Falldefinition.fromDmnData(dmnData);

    assert.ok(falldefinition.klinischesBild.kriterien.length > 0, 'Should have clinical criteria');

    const bauchschmerzen = falldefinition.klinischesBild.kriterien.find(k => k.name === 'Bauchschmerzen');
    assert.ok(bauchschmerzen, 'Should find Bauchschmerzen criterion');
    assert.ok(bauchschmerzen.description, 'Should have description');
  });

  it('should map laboratory diagnostics correctly', async () => {
    const parser = new DmnParser();
    const dmnFile = path.join(projectRoot, 'campylobacter_classification.dmn');
    const dmnData = await parser.parseDmnFile(dmnFile);

    const falldefinition = Falldefinition.fromDmnData(dmnData);

    assert.ok(falldefinition.labordiagnostik.nachweismethoden.length > 0, 'Should have detection methods');

    const kultur = falldefinition.labordiagnostik.nachweismethoden.find(
      m => m.name === 'Erregerisolierung (kulturell)'
    );
    assert.ok(kultur, 'Should find Kultur method');
  });

  it('should map epidemiology correctly', async () => {
    const parser = new DmnParser();
    const dmnFile = path.join(projectRoot, 'campylobacter_classification.dmn');
    const dmnData = await parser.parseDmnFile(dmnFile);

    const falldefinition = Falldefinition.fromDmnData(dmnData);

    assert.ok(falldefinition.epidemiologie.inkubationszeit, 'Should have incubation period');
    assert.ok(falldefinition.epidemiologie.uebertragungswege.length > 0, 'Should have transmission routes');
  });

  it('should map case categories correctly', async () => {
    const parser = new DmnParser();
    const dmnFile = path.join(projectRoot, 'campylobacter_classification.dmn');
    const dmnData = await parser.parseDmnFile(dmnFile);

    const falldefinition = Falldefinition.fromDmnData(dmnData);

    assert.ok(falldefinition.fallkategorien.kategorien.length > 0, 'Should have case categories');

    // Check that categories have expected structure
    const kategorie = falldefinition.fallkategorien.kategorien[0];
    assert.ok(kategorie.ergebnis, 'Should have result');
    assert.ok(kategorie.bedingungen, 'Should have conditions');
  });

  it('should enrich metadata', async () => {
    const parser = new DmnParser();
    const dmnFile = path.join(projectRoot, 'campylobacter_classification.dmn');
    const dmnData = await parser.parseDmnFile(dmnFile);

    const falldefinition = Falldefinition.fromDmnData(dmnData);

    falldefinition.enrichMetadata({
      stand: '01.09.2023',
      icd10: 'A04.5'
    });

    assert.strictEqual(falldefinition.metadata.stand, '01.09.2023');
    assert.strictEqual(falldefinition.metadata.icd10, 'A04.5');
  });

  it('should convert to JSON', async () => {
    const parser = new DmnParser();
    const dmnFile = path.join(projectRoot, 'campylobacter_classification.dmn');
    const dmnData = await parser.parseDmnFile(dmnFile);

    const falldefinition = Falldefinition.fromDmnData(dmnData);
    const json = falldefinition.toJSON();

    assert.ok(json.metadata, 'JSON should have metadata');
    assert.ok(json.klinischesBild, 'JSON should have klinischesBild');
    assert.ok(json.labordiagnostik, 'JSON should have labordiagnostik');
    assert.ok(json.epidemiologie, 'JSON should have epidemiologie');
  });
});
