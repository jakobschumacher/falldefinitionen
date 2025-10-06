# RKI Falldefinition DMN System

A system to model RKI (Robert Koch Institut) Falldefinitionen (case definitions) using DMN 1.3 (Decision Model and Notation) and convert them to Word documents that mimic the original RKI format.

## Overview

This project provides tools to:
- Parse DMN 1.3 XML files containing case definition logic
- Extract structured information about clinical pictures, laboratory diagnostics, and epidemiological criteria
- Generate Word documents (.docx) in the official RKI Falldefinition format
- Enrich DMN data with additional metadata for complete documentation

## Features

- **DMN 1.3 Parser**: Fully extracts decisions, decision tables, input data, and decision requirements diagrams
- **Structured Data Model**: Represents RKI case definitions with proper sections (clinical picture, laboratory diagnostics, epidemiology, case categories)
- **Word Generator**: Creates professionally formatted Word documents matching RKI style
- **Embedded Metadata**: Stores all metadata directly in DMN files using extensionElements (no external enrichment files needed)
- **Metadata Enrichment Tool**: CLI tool to add/update metadata in DMN files
- **CLI Tool**: Command-line interface for easy conversion
- **Automated Tests**: Comprehensive test coverage for all components

## Installation

```bash
npm install
```

## Usage

### CLI (Command Line Interface)

Basic usage:
```bash
node src/cli.js campylobacter_classification.dmn
```

With all options:
```bash
node src/cli.js -i input.dmn -o output.docx -e metadata.json -v
```

Options:
- `-i, --input <file>` - Input DMN file (required)
- `-o, --output <file>` - Output Word document (default: `<input>.docx`)
- `-e, --enrich <file>` - JSON file with additional metadata
- `-v, --verbose` - Enable verbose output
- `-h, --help` - Show help message

### Programmatic API

```javascript
import { convertDmnToWord } from './src/index.js';

await convertDmnToWord(
  'input.dmn',
  'output.docx',
  {
    metadata: {
      stand: '01.09.2023',
      icd10: 'A04.5'
    }
  }
);
```

### Embedding Metadata in DMN Files (Recommended)

The preferred approach is to store metadata directly in the DMN file using extensionElements. This keeps all information in one place.

Use the metadata enrichment tool:
```bash
node src/utils/enrich_dmn_cli.js input.dmn metadata.json
```

The tool adds metadata to the DMN file's `<extensionElements>` section:
```xml
<dmn:definitions xmlns:rki="http://rki.de/schema/falldefinition/1.0" ...>
  <dmn:extensionElements>
    <rki:metadata>
      <rki:krankheit>Campylobacter-Enteritis</rki:krankheit>
      <rki:erreger>Campylobacter spp., darmpathogen</rki:erreger>
      <rki:icd10>A04.5</rki:icd10>
      <rki:stand>01.09.2023</rki:stand>
      <rki:version>Ausgabe 2023</rki:version>
    </rki:metadata>
  </dmn:extensionElements>
  ...
</dmn:definitions>
```

### External Enrichment Files (Optional)

You can still use external JSON files for enrichment during conversion:

```json
{
  "metadata": {
    "krankheit": "Campylobacter-Enteritis",
    "erreger": "Campylobacter spp., darmpathogen",
    "icd10": "A04.5",
    "stand": "01.09.2023",
    "version": "Ausgabe 2023"
  }
}
```

Note: Metadata in the DMN file takes precedence. External enrichment only fills in missing values.

## DMN Structure

The system expects DMN files structured with:

### Input Data Elements
Define clinical criteria, laboratory methods, and epidemiological factors:
```xml
<dmn:inputData id="InputData_Bauchschmerzen" name="Bauchschmerzen">
  <dmn:description>Abdominelle Schmerzen (Bauchschmerzen)</dmn:description>
  <dmn:variable name="bauchschmerzen" typeRef="boolean" />
</dmn:inputData>
```

### Decisions
Organize criteria into sections:
- **Clinical Picture** (Klinisches Bild)
- **Laboratory Diagnostics** (Labordiagnostischer Nachweis)
- **Epidemiological Confirmation** (Epidemiologische Bestätigung)
- **Case Classification** (Übermittlungsdefinition)

### Decision Tables
Define logic for each section using FEEL expressions and decision rules.

## Example

See `campylobacter_classification.dmn` for a complete example of a Campylobacter-Enteritis case definition with embedded metadata.

To generate the Word document:
```bash
# Simple conversion (metadata already in DMN)
node src/cli.js campylobacter_classification.dmn -v

# With external enrichment (optional)
node src/cli.js campylobacter_classification.dmn \
  -e campylobacter_enrichment.json \
  -o campylobacter_falldefinition.docx \
  -v
```

To add/update metadata in a DMN file:
```bash
# Add metadata from JSON file
node src/utils/enrich_dmn_cli.js myfile.dmn metadata.json

# Extract current metadata
node src/utils/enrich_dmn_cli.js --extract myfile.dmn
```

## Project Structure

```
.
├── src/
│   ├── parser/
│   │   ├── dmn_parser.js        # DMN XML parser (reads metadata from extensionElements)
│   │   └── dmn_parser.test.js   # Parser tests
│   ├── models/
│   │   ├── falldefinition.js    # Falldefinition data model
│   │   └── falldefinition.test.js
│   ├── generator/
│   │   ├── word_generator.js    # Word document generator
│   │   └── word_generator.test.js
│   ├── utils/
│   │   ├── dmn_enricher.js      # DMN metadata enricher
│   │   └── enrich_dmn_cli.js    # CLI tool to add metadata to DMN
│   ├── cli.js                   # Main command-line interface
│   └── index.js                 # Main API entry point
├── campylobacter_classification.dmn    # Example DMN file (with embedded metadata)
├── campylobacter_enrichment.json       # Example enrichment data (optional)
└── package.json
```

## Testing

Run all tests:
```bash
npm test
```

Tests cover:
- DMN parsing and data extraction
- Falldefinition model creation and mapping
- Word document generation

## Technical Details

### Dependencies
- **dmn-js** (17.4.0): DMN modeling and rendering
- **dmn-moddle** (11.0.0): DMN metamodel and parsing
- **docx** (9.0.3): Word document generation
- **xml2js** (0.6.2): XML parsing

### DMN 1.3 Compliance
The parser fully supports DMN 1.3 specification including:
- Decision Requirements Diagrams (DRD)
- Decision tables with FEEL expressions
- Information requirements
- Hit policies (FIRST, UNIQUE, etc.)

### Word Document Format
Generated documents include:
- Title page with case definition name
- Clinical picture section with criteria
- Laboratory diagnostics section with methods
- Epidemiology section with transmission routes
- Case categories table
- Reference definition

## Development

### Adding New Features
1. Update the data model in `src/models/falldefinition.js`
2. Modify the parser in `src/parser/dmn_parser.js` if needed
3. Extend the Word generator in `src/generator/word_generator.js`
4. Add tests for new functionality
5. Run `npm test` to ensure all tests pass

### Code Style
- ES6 modules (import/export)
- JSDoc comments for all public methods
- Descriptive variable and function names
- Error handling with try/catch

## License

This project is for use in modeling RKI case definitions. Ensure compliance with applicable regulations when working with public health data.

## Links

- RKI Falldefinitionen: https://www.rki.de/falldefinitionen
- DMN Specification: https://www.omg.org/spec/DMN/
- Robert Koch Institut: https://www.rki.de/

## Support

For questions or issues, refer to the documentation or check the test files for usage examples.
