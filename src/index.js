export { DmnParser } from './parser/dmn_parser.js';
export { Falldefinition } from './models/falldefinition.js';
export { WordGenerator } from './generator/word_generator.js';

/**
 * Main API for converting DMN to Word documents
 */
export async function convertDmnToWord(inputPath, outputPath, enrichmentData = null) {
  const { DmnParser } = await import('./parser/dmn_parser.js');
  const { Falldefinition } = await import('./models/falldefinition.js');
  const { WordGenerator } = await import('./generator/word_generator.js');

  const parser = new DmnParser();
  const generator = new WordGenerator();

  // Parse DMN
  const dmnData = await parser.parseDmnFile(inputPath);

  // Create Falldefinition
  const falldefinition = Falldefinition.fromDmnData(dmnData);

  // Enrich if data provided
  if (enrichmentData && enrichmentData.metadata) {
    falldefinition.enrichMetadata(enrichmentData.metadata);
  }

  // Generate Word document
  await generator.generateDocument(falldefinition, outputPath);

  return {
    success: true,
    outputPath: outputPath,
    falldefinition: falldefinition.toJSON()
  };
}

export default {
  DmnParser,
  Falldefinition,
  WordGenerator,
  convertDmnToWord
};
