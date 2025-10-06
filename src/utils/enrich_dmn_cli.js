#!/usr/bin/env node

import { DmnEnricher } from './dmn_enricher.js';
import fs from 'fs';

/**
 * CLI tool to add metadata to DMN files
 */
class EnrichDmnCLI {
  showHelp() {
    console.log(`
DMN Metadata Enricher
=====================

Add RKI metadata directly into DMN files using extensionElements.

Usage:
  node src/utils/enrich_dmn_cli.js <dmn-file> <enrichment-json> [output-file]

Arguments:
  dmn-file          Input DMN file to enrich
  enrichment-json   JSON file containing metadata
  output-file       Output DMN file (optional, defaults to overwriting input)

Enrichment JSON Format:
  {
    "metadata": {
      "krankheit": "Campylobacter-Enteritis",
      "erreger": "Campylobacter spp., darmpathogen",
      "icd10": "A04.5",
      "stand": "01.09.2023",
      "version": "Ausgabe 2023"
    }
  }

Examples:
  # Enrich DMN file (overwrites original)
  node src/utils/enrich_dmn_cli.js input.dmn metadata.json

  # Enrich DMN file (save to new file)
  node src/utils/enrich_dmn_cli.js input.dmn metadata.json output.dmn

  # Extract metadata from DMN file
  node src/utils/enrich_dmn_cli.js --extract input.dmn
`);
  }

  async run() {
    const args = process.argv.slice(2);

    if (args.length === 0 || args.includes('--help') || args.includes('-h')) {
      this.showHelp();
      process.exit(0);
    }

    // Extract mode
    if (args[0] === '--extract' || args[0] === '-x') {
      if (args.length < 2) {
        console.error('Error: DMN file required for extraction');
        process.exit(1);
      }

      const dmnFile = args[1];
      if (!fs.existsSync(dmnFile)) {
        console.error(`Error: File not found: ${dmnFile}`);
        process.exit(1);
      }

      try {
        const enricher = new DmnEnricher();
        const metadata = await enricher.extractMetadata(dmnFile);

        console.log('Extracted metadata from DMN file:');
        console.log(JSON.stringify({ metadata }, null, 2));
      } catch (error) {
        console.error('Error extracting metadata:', error.message);
        process.exit(1);
      }

      return;
    }

    // Enrich mode
    if (args.length < 2) {
      console.error('Error: DMN file and enrichment JSON required');
      this.showHelp();
      process.exit(1);
    }

    const dmnFile = args[0];
    const enrichmentJson = args[1];
    const outputFile = args[2] || null;

    // Validate files
    if (!fs.existsSync(dmnFile)) {
      console.error(`Error: DMN file not found: ${dmnFile}`);
      process.exit(1);
    }

    if (!fs.existsSync(enrichmentJson)) {
      console.error(`Error: Enrichment JSON not found: ${enrichmentJson}`);
      process.exit(1);
    }

    try {
      const enricher = new DmnEnricher();
      const output = await enricher.enrichFromJson(dmnFile, enrichmentJson, outputFile);

      console.log(`Success! DMN file enriched: ${output}`);
      console.log('\nMetadata added to DMN extensionElements:');

      const metadata = await enricher.extractMetadata(output);
      console.log(JSON.stringify(metadata, null, 2));
    } catch (error) {
      console.error('Error enriching DMN file:', error.message);
      console.error(error.stack);
      process.exit(1);
    }
  }
}

const cli = new EnrichDmnCLI();
cli.run();
