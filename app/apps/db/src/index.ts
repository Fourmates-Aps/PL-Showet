import { v4 as uuidv4 } from "uuid";
import { promises as fs } from "fs";

// An array of 7180 random UUIDs
const randomUUIDs = Array.from({ length: 7180 }, () => uuidv4());

// Write to file uuid.txt
fs.writeFile("uuid.txt", randomUUIDs.join("\n"));

export default {};
