/**
 * Represents an RKI Falldefinition (case definition) structure
 * This model maps DMN elements to the standard RKI case definition format
 */
export class Falldefinition {
  constructor() {
    this.metadata = {
      krankheit: '',
      erreger: '',
      icd10: '',
      stand: '',
      version: ''
    };

    this.klinischesBild = {
      titel: 'Klinisches Bild',
      kriterien: [],
      zusatzinformationen: ''
    };

    this.labordiagnostik = {
      titel: 'Labordiagnostischer Nachweis',
      nachweismethoden: [],
      zusatzinformationen: ''
    };

    this.epidemiologie = {
      titel: 'Epidemiologische Bestätigung',
      inkubationszeit: '',
      uebertragungswege: [],
      zusatzinformationen: ''
    };

    this.fallkategorien = {
      titel: 'Fallkategorien',
      kategorien: []
    };

    this.uebermittlungsdefinition = {
      titel: 'Übermittlungsdefinition',
      kategorien: []
    };

    this.referenzdefinition = {
      titel: 'Referenzdefinition',
      kategorien: []
    };
  }

  /**
   * Create Falldefinition from parsed DMN data
   * @param {Object} dmnData - Parsed DMN data from DmnParser
   * @returns {Falldefinition} Falldefinition instance
   */
  static fromDmnData(dmnData) {
    const falldefinition = new Falldefinition();

    // Extract metadata from DMN (including RKI-specific fields from extensionElements)
    const meta = dmnData.metadata;

    falldefinition.metadata.krankheit = meta.krankheit || meta.name || '';
    falldefinition.metadata.erreger = meta.erreger || meta.name || '';
    falldefinition.metadata.icd10 = meta.icd10 || '';
    falldefinition.metadata.stand = meta.stand || '';
    falldefinition.metadata.version = meta.version || '';

    // Map decisions to Falldefinition sections
    for (const decision of dmnData.decisions) {
      falldefinition.mapDecisionToSection(decision, dmnData.inputData);
    }

    return falldefinition;
  }

  /**
   * Map a DMN decision to the appropriate Falldefinition section
   * @param {Object} decision - Decision object from DMN
   * @param {Array} inputData - Array of input data from DMN
   */
  mapDecisionToSection(decision, inputData) {
    const decisionName = (decision.name || '').toLowerCase();

    if (decisionName.includes('klinisch') || decisionName.includes('clinical')) {
      this.mapClinicalPicture(decision, inputData);
    } else if (decisionName.includes('labor') || decisionName.includes('lab')) {
      this.mapLaboratoryDiagnostics(decision, inputData);
    } else if (decisionName.includes('epidemi') || decisionName.includes('epi')) {
      this.mapEpidemiology(decision, inputData);
    } else if (decisionName.includes('classification') || decisionName.includes('kategorie') ||
               decisionName.includes('übermittlung') || decisionName.includes('uebermittlung')) {
      this.mapCaseCategories(decision);
    }
  }

  /**
   * Map clinical picture decision to klinischesBild section
   * @param {Object} decision - Clinical picture decision
   * @param {Array} inputData - Array of input data
   */
  mapClinicalPicture(decision, inputData) {
    this.klinischesBild.zusatzinformationen = decision.description || '';

    // Extract criteria from information requirements
    const criteria = [];
    for (const req of decision.informationRequirements) {
      if (req.requiredInput) {
        const inputId = req.requiredInput.replace('#', '');
        const input = inputData.find(i => i.id === inputId);
        if (input) {
          criteria.push({
            name: input.name,
            description: input.description,
            variable: input.variable
          });
        }
      }
    }
    this.klinischesBild.kriterien = criteria;

    // Set decision logic
    if (decision.decisionTable) {
      this.klinischesBild.logik = decision.decisionTable;
    }
  }

  /**
   * Map laboratory diagnostics decision to labordiagnostik section
   * @param {Object} decision - Laboratory diagnostics decision
   * @param {Array} inputData - Array of input data
   */
  mapLaboratoryDiagnostics(decision, inputData) {
    this.labordiagnostik.zusatzinformationen = decision.description || '';

    // Extract detection methods from information requirements
    const methoden = [];
    for (const req of decision.informationRequirements) {
      if (req.requiredInput) {
        const inputId = req.requiredInput.replace('#', '');
        const input = inputData.find(i => i.id === inputId);
        if (input) {
          methoden.push({
            name: input.name,
            description: input.description,
            variable: input.variable
          });
        }
      }
    }
    this.labordiagnostik.nachweismethoden = methoden;

    // Set decision logic
    if (decision.decisionTable) {
      this.labordiagnostik.logik = decision.decisionTable;
    }
  }

  /**
   * Map epidemiology decision to epidemiologie section
   * @param {Object} decision - Epidemiology decision
   * @param {Array} inputData - Array of input data
   */
  mapEpidemiology(decision, inputData) {
    const description = decision.description || '';
    this.epidemiologie.zusatzinformationen = description;

    // Extract incubation period from description
    const inkubationMatch = description.match(/Inkubationszeit[:\s]+([^\n.]+)/i);
    if (inkubationMatch) {
      this.epidemiologie.inkubationszeit = inkubationMatch[1].trim();
    }

    // Extract transmission routes from information requirements
    const wege = [];
    for (const req of decision.informationRequirements) {
      if (req.requiredInput) {
        const inputId = req.requiredInput.replace('#', '');
        const input = inputData.find(i => i.id === inputId);
        if (input) {
          wege.push({
            name: input.name,
            description: input.description,
            variable: input.variable
          });
        }
      }
    }
    this.epidemiologie.uebertragungswege = wege;

    // Set decision logic
    if (decision.decisionTable) {
      this.epidemiologie.logik = decision.decisionTable;
    }
  }

  /**
   * Map case classification decision to fallkategorien section
   * @param {Object} decision - Case classification decision
   */
  mapCaseCategories(decision) {
    if (!decision.decisionTable) return;

    const kategorien = [];

    // Extract case categories from decision table rules
    for (const rule of decision.decisionTable.rules) {
      const kategorie = {
        id: rule.id,
        bedingungen: [],
        ergebnis: {}
      };

      // Map input conditions
      for (let i = 0; i < rule.inputEntries.length; i++) {
        const entry = rule.inputEntries[i];
        const input = decision.decisionTable.inputs[i];

        kategorie.bedingungen.push({
          label: input.label,
          wert: entry.text
        });
      }

      // Map output results
      for (let i = 0; i < rule.outputEntries.length; i++) {
        const entry = rule.outputEntries[i];
        const output = decision.decisionTable.outputs[i];

        if (output.name === 'category') {
          kategorie.ergebnis.kategorie = entry.text.replace(/"/g, '');
        } else if (output.name === 'transmit') {
          kategorie.ergebnis.uebermitteln = entry.text === 'true';
        } else if (output.label && output.label.includes('Referenz')) {
          kategorie.ergebnis.referenz = entry.text === 'true';
        }
      }

      // Only add if category is defined
      if (kategorie.ergebnis.kategorie) {
        kategorien.push(kategorie);
      }
    }

    this.fallkategorien.kategorien = kategorien;

    // Split into transmission and reference definitions
    this.uebermittlungsdefinition.kategorien = kategorien.filter(k => k.ergebnis.uebermitteln);
    this.referenzdefinition.kategorien = kategorien.filter(k => k.ergebnis.referenz);
  }

  /**
   * Enrich the Falldefinition with additional metadata
   * @param {Object} metadata - Additional metadata to add
   */
  enrichMetadata(metadata) {
    Object.assign(this.metadata, metadata);
  }

  /**
   * Convert to JSON representation
   * @returns {Object} JSON representation of Falldefinition
   */
  toJSON() {
    return {
      metadata: this.metadata,
      klinischesBild: this.klinischesBild,
      labordiagnostik: this.labordiagnostik,
      epidemiologie: this.epidemiologie,
      fallkategorien: this.fallkategorien,
      uebermittlungsdefinition: this.uebermittlungsdefinition,
      referenzdefinition: this.referenzdefinition
    };
  }
}

export default Falldefinition;
