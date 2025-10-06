import fs from 'fs';
import xml2js from 'xml2js';

/**
 * Enriches DMN files with RKI metadata in extensionElements
 * This allows storing all information directly in the DMN file
 */
export class DmnEnricher {
  constructor() {
    this.parser = new xml2js.Parser({
      explicitArray: false,
      mergeAttrs: true,
      xmlns: true
    });

    this.builder = new xml2js.Builder({
      xmldec: { version: '1.0', encoding: 'UTF-8' },
      renderOpts: { pretty: true, indent: '  ' }
    });
  }

  /**
   * Add or update RKI metadata in a DMN file
   * @param {string} dmnFilePath - Path to DMN file
   * @param {Object} metadata - Metadata object with krankheit, erreger, icd10, stand, version
   * @param {string} outputPath - Output path (optional, defaults to overwriting input)
   */
  async enrichDmnFile(dmnFilePath, metadata, outputPath = null) {
    const xmlContent = fs.readFileSync(dmnFilePath, 'utf-8');
    const result = await this.parser.parseStringPromise(xmlContent);

    const definitions = result['dmn:definitions'];
    if (!definitions) {
      throw new Error('Invalid DMN file: no definitions element found');
    }

    // Ensure extensionElements exists
    if (!definitions['dmn:extensionElements']) {
      definitions['dmn:extensionElements'] = {};
    }

    const extensionElements = definitions['dmn:extensionElements'];

    // Create or update RKI metadata
    const rkiMetadata = {
      $: { 'xmlns:rki': 'http://rki.de/schema/falldefinition/1.0' }
    };

    if (metadata.krankheit) {
      rkiMetadata['rki:krankheit'] = metadata.krankheit;
    }
    if (metadata.erreger) {
      rkiMetadata['rki:erreger'] = metadata.erreger;
    }
    if (metadata.icd10) {
      rkiMetadata['rki:icd10'] = metadata.icd10;
    }
    if (metadata.stand) {
      rkiMetadata['rki:stand'] = metadata.stand;
    }
    if (metadata.version) {
      rkiMetadata['rki:version'] = metadata.version;
    }

    extensionElements['rki:metadata'] = rkiMetadata;

    // Add RKI namespace to root if not present
    if (!definitions.$['xmlns:rki']) {
      definitions.$['xmlns:rki'] = 'http://rki.de/schema/falldefinition/1.0';
    }

    // Build XML
    const enrichedXml = this.builder.buildObject(result);

    // Write to file
    const output = outputPath || dmnFilePath;
    fs.writeFileSync(output, enrichedXml, 'utf-8');

    return output;
  }

  /**
   * Extract RKI metadata from a DMN file
   * @param {string} dmnFilePath - Path to DMN file
   * @returns {Object} Metadata object
   */
  async extractMetadata(dmnFilePath) {
    const xmlContent = fs.readFileSync(dmnFilePath, 'utf-8');
    const result = await this.parser.parseStringPromise(xmlContent);

    const definitions = result['dmn:definitions'];
    const extensionElements = definitions['dmn:extensionElements'];

    if (!extensionElements || !extensionElements['rki:metadata']) {
      return {
        krankheit: '',
        erreger: '',
        icd10: '',
        stand: '',
        version: ''
      };
    }

    const rkiMetadata = extensionElements['rki:metadata'];

    // Helper to extract value (handles both string and object with _ property)
    const extractValue = (val) => {
      if (typeof val === 'string') return val;
      if (val && val._) return val._;
      return '';
    };

    return {
      krankheit: extractValue(rkiMetadata['rki:krankheit']),
      erreger: extractValue(rkiMetadata['rki:erreger']),
      icd10: extractValue(rkiMetadata['rki:icd10']),
      stand: extractValue(rkiMetadata['rki:stand']),
      version: extractValue(rkiMetadata['rki:version'])
    };
  }

  /**
   * Enrich DMN file from JSON enrichment file
   * @param {string} dmnFilePath - Path to DMN file
   * @param {string} enrichmentJsonPath - Path to enrichment JSON file
   * @param {string} outputPath - Output path (optional)
   */
  async enrichFromJson(dmnFilePath, enrichmentJsonPath, outputPath = null) {
    const enrichmentData = JSON.parse(fs.readFileSync(enrichmentJsonPath, 'utf-8'));

    if (!enrichmentData.metadata) {
      throw new Error('Enrichment file must contain a "metadata" object');
    }

    return this.enrichDmnFile(dmnFilePath, enrichmentData.metadata, outputPath);
  }
}

export default DmnEnricher;
