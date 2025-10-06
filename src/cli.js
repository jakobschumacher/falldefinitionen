#!/usr/bin/env node

import { DmnParser } from './parser/dmn_parser.js';
import { Falldefinition } from './models/falldefinition.js';
import { WordGenerator } from './generator/word_generator.js';
import path from 'path';
import fs from 'fs';

/**
 * CLI for converting DMN files to Word documents
 */
class FalldefinitionCLI {
  constructor() {
    this.parser = new DmnParser();
    this.generator = new WordGenerator();
  }

  /**
   * Parse command line arguments
   * @returns {Object} Parsed arguments
   */
  parseArgs() {
    const args = process.argv.slice(2);

    if (args.length === 0 || args.includes('--help') || args.includes('-h')) {
      this.showHelp();
      process.exit(0);
    }

    const config = {
      inputFile: null,
      outputFile: null,
      enrichFile: null,
      verbose: false
    };

    for (let i = 0; i < args.length; i++) {
      const arg = args[i];

      if (arg === '--input' || arg === '-i') {
        config.inputFile = args[++i];
      } else if (arg === '--output' || arg === '-o') {
        config.outputFile = args[++i];
      } else if (arg === '--enrich' || arg === '-e') {
        config.enrichFile = args[++i];
      } else if (arg === '--verbose' || arg === '-v') {
        config.verbose = true;
      } else if (!arg.startsWith('-')) {
        // Assume it's the input file
        config.inputFile = arg;
      }
    }

    // Validation
    if (!config.inputFile) {
      console.error('Error: Input DMN file is required');
      this.showHelp();
      process.exit(1);
    }

    if (!fs.existsSync(config.inputFile)) {
      console.error(`Error: Input file not found: ${config.inputFile}`);
      process.exit(1);
    }

    // Default output file name
    if (!config.outputFile) {
      const basename = path.basename(config.inputFile, '.dmn');
      config.outputFile = `${basename}.docx`;
    }

    return config;
  }

  /**
   * Show help message
   */
  showHelp() {
    console.log(`
RKI Falldefinition DMN to Word Converter
=========================================

Usage:
  node src/cli.js <input.dmn> [options]

Options:
  -i, --input <file>     Input DMN file (required)
  -o, --output <file>    Output Word document file (default: <input>.docx)
  -e, --enrich <file>    JSON file with additional metadata to enrich the DMN
  -v, --verbose          Enable verbose output
  -h, --help             Show this help message

Examples:
  node src/cli.js campylobacter_classification.dmn
  node src/cli.js -i input.dmn -o output.docx
  node src/cli.js input.dmn --enrich metadata.json --verbose

Enrichment File Format:
  {
    "metadata": {
      "stand": "01.09.2023",
      "version": "1.0",
      "icd10": "A04.5"
    }
  }
`);
  }

  /**
   * Run the conversion
   * @param {Object} config - Configuration object
   */
  async run(config) {
    try {
      if (config.verbose) {
        console.log(`Parsing DMN file: ${config.inputFile}`);
      }

      // Parse DMN file
      const dmnData = await this.parser.parseDmnFile(config.inputFile);

      if (config.verbose) {
        console.log(`Found ${dmnData.decisions.length} decisions`);
        console.log(`Found ${dmnData.inputData.length} input data elements`);
      }

      // Create Falldefinition
      const falldefinition = Falldefinition.fromDmnData(dmnData);

      // Enrich with additional metadata if provided
      if (config.enrichFile) {
        if (config.verbose) {
          console.log(`Loading enrichment data from: ${config.enrichFile}`);
        }

        if (!fs.existsSync(config.enrichFile)) {
          console.warn(`Warning: Enrichment file not found: ${config.enrichFile}`);
        } else {
          const enrichData = JSON.parse(fs.readFileSync(config.enrichFile, 'utf-8'));
          if (enrichData.metadata) {
            falldefinition.enrichMetadata(enrichData.metadata);
          }
        }
      }

      if (config.verbose) {
        console.log(`Generating Word document: ${config.outputFile}`);
      }

      // Generate Word document
      await this.generator.generateDocument(falldefinition, config.outputFile);

      console.log(`Success! Word document created: ${config.outputFile}`);

      // Optionally save JSON representation
      if (config.verbose) {
        const jsonFile = config.outputFile.replace('.docx', '.json');
        fs.writeFileSync(jsonFile, JSON.stringify(falldefinition.toJSON(), null, 2));
        console.log(`JSON representation saved: ${jsonFile}`);
      }
    } catch (error) {
      console.error('Error during conversion:', error.message);
      if (config.verbose) {
        console.error(error.stack);
      }
      process.exit(1);
    }
  }
}

// Run CLI
const cli = new FalldefinitionCLI();
const config = cli.parseArgs();
cli.run(config);
