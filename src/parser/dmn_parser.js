import fs from 'fs';
import xml2js from 'xml2js';

/**
 * Parses DMN 1.3 XML files to extract RKI Falldefinition case definition components
 */
export class DmnParser {
  constructor() {
    this.parser = new xml2js.Parser({
      explicitArray: false,
      mergeAttrs: true,
      xmlns: false,
      tagNameProcessors: [xml2js.processors.stripPrefix]
    });
  }

  /**
   * Parse a DMN file and extract all relevant information
   * @param {string} filePath - Path to the DMN XML file
   * @returns {Promise<Object>} Parsed Falldefinition data
   */
  async parseDmnFile(filePath) {
    const xmlContent = fs.readFileSync(filePath, 'utf-8');
    const result = await this.parser.parseStringPromise(xmlContent);

    const definitions = result.definitions;

    return {
      metadata: this.extractMetadata(definitions),
      inputData: this.extractInputData(definitions),
      decisions: this.extractDecisions(definitions),
      drd: this.extractDrd(definitions)
    };
  }

  /**
   * Extract metadata from DMN definitions
   * @param {Object} definitions - DMN definitions object
   * @returns {Object} Metadata
   */
  extractMetadata(definitions) {
    const metadata = {
      id: definitions.id,
      name: definitions.name,
      namespace: definitions.namespace,
      exporter: definitions.exporter,
      exporterVersion: definitions.exporterVersion,
      executionPlatform: definitions.executionPlatform,
      executionPlatformVersion: definitions.executionPlatformVersion
    };

    // Extract RKI-specific metadata from extensionElements
    const extensionElements = definitions.extensionElements;
    if (extensionElements && extensionElements.metadata) {
      const rkiMetadata = extensionElements.metadata;

      if (rkiMetadata.krankheit) {
        metadata.krankheit = rkiMetadata.krankheit;
      }
      if (rkiMetadata.erreger) {
        metadata.erreger = rkiMetadata.erreger;
      }
      if (rkiMetadata.icd10) {
        metadata.icd10 = rkiMetadata.icd10;
      }
      if (rkiMetadata.stand) {
        metadata.stand = rkiMetadata.stand;
      }
      if (rkiMetadata.version) {
        metadata.version = rkiMetadata.version;
      }
    }

    return metadata;
  }

  /**
   * Extract all input data elements
   * @param {Object} definitions - DMN definitions object
   * @returns {Array} Array of input data objects
   */
  extractInputData(definitions) {
    const inputDataElements = definitions.inputData;
    if (!inputDataElements) return [];

    const inputs = Array.isArray(inputDataElements) ? inputDataElements : [inputDataElements];

    return inputs.map(input => {
      const variable = input.variable;
      const description = input.description || '';

      return {
        id: input.id,
        name: input.name,
        description: description,
        variable: variable ? {
          id: variable.id,
          name: variable.name,
          typeRef: variable.typeRef
        } : null
      };
    });
  }

  /**
   * Extract all decisions with their decision tables
   * @param {Object} definitions - DMN definitions object
   * @returns {Array} Array of decision objects
   */
  extractDecisions(definitions) {
    const decisionElements = definitions.decision;
    if (!decisionElements) return [];

    const decisions = Array.isArray(decisionElements) ? decisionElements : [decisionElements];

    return decisions.map(decision => {
      return {
        id: decision.id,
        name: decision.name,
        description: decision.description || '',
        informationRequirements: this.extractInformationRequirements(decision),
        decisionTable: this.extractDecisionTable(decision)
      };
    });
  }

  /**
   * Extract information requirements from a decision
   * @param {Object} decision - Decision object
   * @returns {Array} Array of information requirements
   */
  extractInformationRequirements(decision) {
    const reqElements = decision.informationRequirement;
    if (!reqElements) return [];

    const requirements = Array.isArray(reqElements) ? reqElements : [reqElements];

    return requirements.map(req => {
      const requiredInput = req.requiredInput;
      const requiredDecision = req.requiredDecision;

      return {
        id: req.id,
        requiredInput: requiredInput ? requiredInput.href : null,
        requiredDecision: requiredDecision ? requiredDecision.href : null
      };
    });
  }

  /**
   * Extract decision table from a decision
   * @param {Object} decision - Decision object
   * @returns {Object|null} Decision table object
   */
  extractDecisionTable(decision) {
    const decisionTable = decision.decisionTable;
    if (!decisionTable) return null;

    return {
      id: decisionTable.id,
      hitPolicy: decisionTable.hitPolicy || 'FIRST',
      inputs: this.extractTableInputs(decisionTable),
      outputs: this.extractTableOutputs(decisionTable),
      rules: this.extractTableRules(decisionTable)
    };
  }

  /**
   * Extract inputs from a decision table
   * @param {Object} decisionTable - Decision table object
   * @returns {Array} Array of input objects
   */
  extractTableInputs(decisionTable) {
    const inputElements = decisionTable.input;
    if (!inputElements) return [];

    const inputs = Array.isArray(inputElements) ? inputElements : [inputElements];

    return inputs.map(input => {
      const inputExpression = input.inputExpression;

      return {
        id: input.id,
        label: input.label,
        expression: inputExpression ? {
          id: inputExpression.id,
          typeRef: inputExpression.typeRef,
          text: inputExpression.text
        } : null
      };
    });
  }

  /**
   * Extract outputs from a decision table
   * @param {Object} decisionTable - Decision table object
   * @returns {Array} Array of output objects
   */
  extractTableOutputs(decisionTable) {
    const outputElements = decisionTable.output;
    if (!outputElements) return [];

    const outputs = Array.isArray(outputElements) ? outputElements : [outputElements];

    return outputs.map(output => ({
      id: output.id,
      label: output.label,
      name: output.name,
      typeRef: output.typeRef
    }));
  }

  /**
   * Extract rules from a decision table
   * @param {Object} decisionTable - Decision table object
   * @returns {Array} Array of rule objects
   */
  extractTableRules(decisionTable) {
    const ruleElements = decisionTable.rule;
    if (!ruleElements) return [];

    const rules = Array.isArray(ruleElements) ? ruleElements : [ruleElements];

    return rules.map(rule => {
      const inputEntries = rule.inputEntry;
      const outputEntries = rule.outputEntry;

      const inputs = Array.isArray(inputEntries) ? inputEntries : [inputEntries];
      const outputs = Array.isArray(outputEntries) ? outputEntries : [outputEntries];

      return {
        id: rule.id,
        inputEntries: inputs.map(entry => ({
          id: entry.id,
          text: entry.text
        })),
        outputEntries: outputs.map(entry => ({
          id: entry.id,
          text: entry.text
        }))
      };
    });
  }

  /**
   * Extract DRD (Decision Requirements Diagram) information
   * @param {Object} definitions - DMN definitions object
   * @returns {Object|null} DRD object
   */
  extractDrd(definitions) {
    const dmndi = definitions.DMNDI;
    if (!dmndi) return null;

    const diagram = dmndi.DMNDiagram;
    if (!diagram) return null;

    return {
      id: diagram.id,
      shapes: this.extractShapes(diagram),
      edges: this.extractEdges(diagram)
    };
  }

  /**
   * Extract shapes from DRD
   * @param {Object} diagram - Diagram object
   * @returns {Array} Array of shape objects
   */
  extractShapes(diagram) {
    const shapeElements = diagram.DMNShape;
    if (!shapeElements) return [];

    const shapes = Array.isArray(shapeElements) ? shapeElements : [shapeElements];

    return shapes.map(shape => {
      const bounds = shape.Bounds;

      return {
        id: shape.id,
        dmnElementRef: shape.dmnElementRef,
        bounds: bounds ? {
          x: parseFloat(bounds.x),
          y: parseFloat(bounds.y),
          width: parseFloat(bounds.width),
          height: parseFloat(bounds.height)
        } : null
      };
    });
  }

  /**
   * Extract edges from DRD
   * @param {Object} diagram - Diagram object
   * @returns {Array} Array of edge objects
   */
  extractEdges(diagram) {
    const edgeElements = diagram.DMNEdge;
    if (!edgeElements) return [];

    const edges = Array.isArray(edgeElements) ? edgeElements : [edgeElements];

    return edges.map(edge => {
      const waypoints = edge.waypoint;
      const points = Array.isArray(waypoints) ? waypoints : [waypoints];

      return {
        id: edge.id,
        dmnElementRef: edge.dmnElementRef,
        waypoints: points.map(point => ({
          x: parseFloat(point.x),
          y: parseFloat(point.y)
        }))
      };
    });
  }
}

export default DmnParser;
