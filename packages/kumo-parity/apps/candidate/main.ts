// Resolved by src/apps.ts to the Effect UI port's parity entry, or to a stub that reports every fixture as missing.
import { mount } from "virtual:kumo-parity-candidate";
import { start } from "../shared/harness.ts";
import "./styles.css";

void start(mount);
