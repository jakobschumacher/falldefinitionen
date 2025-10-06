# RKI Falldefinition DMN System - Technical Documentation

## Project Overview

This project implements a complete system for modeling RKI (Robert Koch Institut) Falldefinitionen (case definitions) using DMN 1.3 (Decision Model and Notation) and converting them into Word documents that match the official RKI format.

## Architecture

### Components

1. **DMN Parser** (`src/parser/dmn_parser.js`)
   - Parses DMN 1.3 XML files
   - Extracts metadata, input data, decisions, decision tables, and DRD information
   - Uses xml2js library with namespace stripping for clean data extraction

2. **Falldefinition Model** (`src/models/falldefinition.js`)
   - Represents the structured RKI case definition format
   - Maps DMN elements to appropriate sections (clinical picture, laboratory diagnostics, epidemiology, case categories)
   - Supports metadata enrichment from external JSON files

3. **Word Generator** (`src/generator/word_generator.js`)
   - Creates Word documents using docx library
   - Implements RKI formatting standards (headings, paragraphs, tables)
   - Generates sections for clinical criteria, laboratory methods, epidemiology, and case classifications

4. **CLI Interface** (`src/cli.js`)
   - Command-line tool for DMN to Word conversion
   - Supports input/output file specification
   - Allows enrichment data injection
   - Verbose mode for debugging

## Data Flow

```
DMN File (.dmn)
    ↓
DmnParser.parseDmnFile()
    ↓
Parsed DMN Data (JSON)
    ↓
Falldefinition.fromDmnData()
    ↓
Falldefinition Model
    ↓ (optional)
enrichMetadata() ← Enrichment JSON
    ↓
WordGenerator.generateDocument()
    ↓
Word Document (.docx)
```

## DMN Structure Mapping

### Input Data → Criteria
Input data elements represent individual criteria such as symptoms, test results, or exposure factors.

Example:
```xml
<dmn:inputData id="InputData_Bauchschmerzen" name="Bauchschmerzen">
  <dmn:description>Abdominelle Schmerzen (Bauchschmerzen)</dmn:description>
  <dmn:variable name="bauchschmerzen" typeRef="boolean" />
</dmn:inputData>
```

Maps to criteria in clinical picture, laboratory diagnostics, or epidemiology sections.

### Decisions → Sections
Decisions are categorized by name pattern matching:
- Names containing "klinisch" or "clinical" → Clinical Picture section
- Names containing "labor" or "lab" → Laboratory Diagnostics section
- Names containing "epidemi" or "epi" → Epidemiology section
- Names containing "classification", "kategorie", or "übermittlung" → Case Categories

### Decision Tables → Logic
Decision tables define the logic for determining whether criteria are met.

Example structure:
```xml
<dmn:decisionTable hitPolicy="FIRST">
  <dmn:input label="Bauchschmerzen">
    <dmn:inputExpression typeRef="boolean">
      <dmn:text>bauchschmerzen</dmn:text>
    </dmn:inputExpression>
  </dmn:input>
  <dmn:output label="Klinisches Bild erfüllt" name="clinical" typeRef="boolean"/>
  <dmn:rule>
    <dmn:inputEntry><dmn:text>true</dmn:text></dmn:inputEntry>
    <dmn:outputEntry><dmn:text>true</dmn:text></dmn:outputEntry>
  </dmn:rule>
</dmn:decisionTable>
```

## Metadata Storage in DMN

**Recommended Approach: Embedded Metadata**

Metadata is now stored directly in the DMN file using DMN 1.3's `extensionElements`, following the standard:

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

**Benefits:**
- All information in one file
- No need for separate enrichment files
- Version control friendly
- DMN editors that support extensionElements can display this metadata

**Tools:**
- `DmnEnricher` class: Programmatically add/update metadata
- `enrich_dmn_cli.js`: CLI tool for metadata management
- External JSON enrichment still supported for backward compatibility

## Word Document Structure

Generated documents follow this structure:

1. **Title Page**
   - "RKI-Falldefinition" heading
   - Disease/pathogen name
   - Date (Stand)

2. **Clinical Picture Section**
   - Heading: "Klinisches Bild"
   - Description/additional information
   - Bulleted list of criteria with descriptions

3. **Laboratory Diagnostics Section**
   - Heading: "Labordiagnostischer Nachweis"
   - Bulleted list of detection methods
   - Additional information block

4. **Epidemiology Section**
   - Heading: "Epidemiologische Bestätigung"
   - Incubation period
   - Bulleted list of transmission routes

5. **Case Categories Section**
   - Heading: "Fallkategorien und Übermittlungsdefinition"
   - Table with columns: Category, Clinical Picture, Laboratory, Epidemiology, Transmission
   - Reference definition summary

## Testing Strategy

### Unit Tests
- **DmnParser**: Tests for XML parsing, metadata extraction, decision extraction, rule extraction
- **Falldefinition**: Tests for model creation, section mapping, enrichment
- **WordGenerator**: Tests for document generation, section creation

### Integration Tests
- End-to-end conversion from DMN to Word
- Validation of output file creation
- JSON export verification

### Test Coverage
All major components have comprehensive test coverage:
- 17 tests total
- 100% pass rate
- Covers parsing, modeling, and generation

## Key Implementation Details

### XML Parsing
The parser uses xml2js with these settings:
- `explicitArray: false` - Simplifies single-element arrays
- `mergeAttrs: true` - Merges attributes into main object
- `xmlns: false` - Disables namespace handling
- `tagNameProcessors: [stripPrefix]` - Removes namespace prefixes

### Name Pattern Matching
Decision mapping uses flexible pattern matching to support both German and English terms:
- "klinisch" or "clinical" for clinical picture
- "labor" or "lab" for laboratory
- "epidemi" or "epi" for epidemiology

### Error Handling
- File existence checks before parsing
- Graceful handling of missing enrichment files
- Validation of required DMN elements
- Detailed error messages in verbose mode

## Future Enhancements

Potential areas for expansion:
1. **Visual DMN Editor Integration**: Use dmn-js for visual editing
2. **Validation**: Add schema validation for DMN files
3. **Multiple Formats**: Support PDF, HTML output in addition to Word
4. **Template System**: Allow custom Word templates
5. **Batch Processing**: Convert multiple DMN files at once
6. **Web Interface**: Create a web-based conversion tool

## Development Workflow

1. **Create/Edit DMN**: Use DMN editor (e.g., Camunda Modeler) to create case definitions
2. **Add Descriptions**: Ensure all input data and decisions have descriptions
3. **Create Enrichment**: Prepare JSON file with additional metadata
4. **Test**: Run automated tests to ensure system integrity
5. **Convert**: Use CLI to generate Word document
6. **Review**: Check generated document for accuracy and formatting

## Dependencies

### Production
- **dmn-js**: DMN modeling capabilities (not directly used in CLI, available for future features)
- **dmn-moddle**: DMN metamodel support
- **docx**: Word document generation with full formatting support
- **xml2js**: Robust XML parsing

### Development
- Node.js built-in test runner (node:test)
- Node.js built-in assertions (node:assert)

## Configuration

No external configuration files needed. All settings are embedded in the code or provided via:
- Command-line arguments
- Enrichment JSON files
- DMN file structure

## Performance Considerations

- XML parsing is synchronous for simplicity
- Word generation uses streaming where possible
- Memory usage is proportional to DMN file size
- Typical conversion time: <1 second for standard case definitions

## Security Notes

- No external network calls
- File system access limited to input/output operations
- No code execution from DMN files (only data extraction)
- Suitable for processing sensitive health data with appropriate access controls

## Maintenance

### Code Organization
- Clear separation of concerns (parsing, modeling, generation)
- Comprehensive JSDoc comments
- Descriptive naming conventions
- Minimal external dependencies

### Testing
Run tests before any commits:
```bash
npm test
```

### Updates
To update dependencies:
```bash
npm update
```

## Example Campylobacter Case Definition

The included example demonstrates:
- 4 decisions (clinical, laboratory, epidemiology, classification)
- 23 input data elements
- Multiple decision tables with OR logic
- Proper use of descriptions for documentation
- Complete case category mapping

## Support and Documentation

- See README.md for user-facing documentation
- Test files demonstrate API usage
- JSDoc comments provide inline documentation
- DMN 1.3 specification: https://www.omg.org/spec/DMN/1.3/
- RKI Falldefinitionen: https://www.rki.de/falldefinitionen

## Version History

### Version 1.1.0 (2025-10-06)
- Added embedded metadata support using DMN extensionElements
- Created DmnEnricher utility for metadata management
- Parser now extracts RKI metadata from DMN files
- External enrichment files now optional
- All metadata can be stored directly in DMN files

### Version 1.0.0 (2025-10-06)
- Initial release
- Full DMN 1.3 parsing support
- Word document generation
- CLI tool
- Comprehensive test coverage
- Documentation
