import { describe, it } from 'node:test';
import assert from 'node:assert';
import { DmnParser } from './dmn_parser.js';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '../..');

describe('DmnParser', () => {
  it('should parse DMN file successfully', async () => {
    const parser = new DmnParser();
    const dmnFile = path.join(projectRoot, 'campylobacter_classification.dmn');

    const result = await parser.parseDmnFile(dmnFile);

    assert.ok(result, 'Result should exist');
    assert.ok(result.metadata, 'Metadata should exist');
    assert.ok(result.inputData, 'InputData should exist');
    assert.ok(result.decisions, 'Decisions should exist');
  });

  it('should extract metadata correctly', async () => {
    const parser = new DmnParser();
    const dmnFile = path.join(projectRoot, 'campylobacter_classification.dmn');

    const result = await parser.parseDmnFile(dmnFile);

    assert.strictEqual(result.metadata.name, 'Campylobacter-Enteritis Falldefinition');
    assert.strictEqual(result.metadata.namespace, 'http://rki.de/dmn/campylobacter');
  });

  it('should extract input data elements', async () => {
    const parser = new DmnParser();
    const dmnFile = path.join(projectRoot, 'campylobacter_classification.dmn');

    const result = await parser.parseDmnFile(dmnFile);

    assert.ok(Array.isArray(result.inputData), 'InputData should be an array');
    assert.ok(result.inputData.length > 0, 'Should have at least one input data element');

    // Check first input data
    const firstInput = result.inputData.find(i => i.id === 'InputData_Bauchschmerzen');
    assert.ok(firstInput, 'Should find Bauchschmerzen input');
    assert.strictEqual(firstInput.name, 'Bauchschmerzen');
    assert.ok(firstInput.description, 'Should have description');
  });

  it('should extract decisions', async () => {
    const parser = new DmnParser();
    const dmnFile = path.join(projectRoot, 'campylobacter_classification.dmn');

    const result = await parser.parseDmnFile(dmnFile);

    assert.ok(Array.isArray(result.decisions), 'Decisions should be an array');
    assert.ok(result.decisions.length > 0, 'Should have at least one decision');

    // Check clinical picture decision
    const clinicalDecision = result.decisions.find(d => d.id === 'clinical_picture');
    assert.ok(clinicalDecision, 'Should find clinical picture decision');
    assert.strictEqual(clinicalDecision.name, 'Klinisches Bild');
    assert.ok(clinicalDecision.decisionTable, 'Should have decision table');
  });

  it('should extract decision table rules', async () => {
    const parser = new DmnParser();
    const dmnFile = path.join(projectRoot, 'campylobacter_classification.dmn');

    const result = await parser.parseDmnFile(dmnFile);

    const clinicalDecision = result.decisions.find(d => d.id === 'clinical_picture');
    assert.ok(clinicalDecision.decisionTable.rules, 'Should have rules');
    assert.ok(clinicalDecision.decisionTable.rules.length > 0, 'Should have at least one rule');

    const firstRule = clinicalDecision.decisionTable.rules[0];
    assert.ok(firstRule.inputEntries, 'Should have input entries');
    assert.ok(firstRule.outputEntries, 'Should have output entries');
  });

  it('should extract information requirements', async () => {
    const parser = new DmnParser();
    const dmnFile = path.join(projectRoot, 'campylobacter_classification.dmn');

    const result = await parser.parseDmnFile(dmnFile);

    const clinicalDecision = result.decisions.find(d => d.id === 'clinical_picture');
    assert.ok(clinicalDecision.informationRequirements, 'Should have information requirements');
    assert.ok(clinicalDecision.informationRequirements.length > 0, 'Should have at least one requirement');
  });
});
