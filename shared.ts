import fs from "node:fs";

/**
 * @param filePath The path of the file to be read.
 * @returns The input text file as an array, broken by newlines.
 */
export default function readFile(filePath: string){
	return fs.readFileSync(filePath, "utf8").split("\r\n");
}