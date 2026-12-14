"use strict";
const { HttpsError } = require("firebase-functions/v2/https");
const { wilmaDeploymentProject } = require("./wilma-project");

const LAB_PROJECT = "gradecrew-staging-2026";
const SCHOOL_MESSAGE = "Im Schulmodus ist diese Funktion deaktiviert. Bitte Aufgaben und Bewertungen manuell bearbeiten.";

// Only server configuration can select the lab. Its data must be synthetic.
// This is a deployment boundary, not a classifier of the submitted content.
function syntheticLab(env = process.env) {
  if (env.GRADECREW_DATA_MODE !== "synthetic-lab") return false;
  if (env.GCP_PROJECT !== undefined && env.GCP_PROJECT !== LAB_PROJECT) return false;
  try {
    if (env.FIREBASE_CONFIG !== undefined) {
      const config = JSON.parse(env.FIREBASE_CONFIG);
      if (!config || Array.isArray(config) || typeof config !== "object") return false;
      if (config.projectId !== undefined && config.projectId !== LAB_PROJECT) return false;
    }
    return wilmaDeploymentProject(env) === LAB_PROJECT;
  } catch {
    return false;
  }
}

function requireLab() {
  if (!syntheticLab()) throw new HttpsError("failed-precondition", SCHOOL_MESSAGE);
}
module.exports = { syntheticLab, requireLab, SCHOOL_MESSAGE };
