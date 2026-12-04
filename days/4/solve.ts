import { readFile, printResults } from "../../shared.ts";

const EMPTY_COLOR = "?";

function solve(barcodes: string[]) {
	let numInstructions = 0;

	// For each barcode, find the shortest repeating pattern that forms the whole barcode
	// The length of the instructions DO NOT have to divide cleanly into the barcode length

	// Checking:
	// Let a barcode be B[1...n]
	// If the instruction is length 1, then check B[1...n] are equal
	// If the instruction is length 2, then check B[1] == B[3]... and B[2] == B[4]...
	// If the instruction is length 3, then check B[1] == B[4]... and B[2] == B[5] and B[3] == B[6]...
	// If the instruction is length n, then check B[1] == B[n+1]... and B[2] == B[n+2]... until B[n] == B[2n]...

	// So we don't even need to know the color of the instruction
	// We only need to check whether there exists a color in each slot of the instruction, that allows for the equalities to pass

	// e.g. for B[1] == B[3] == B[5], if there exists more than 1 unique color in slot 1/3/5, 
	// then it's impossible to have instruction of length 2
	// ? tiles don't count as a color

	// Note that you can't just compare e.g. B[3], B[5] to B[1], because B[1] can be ?

	for (const barcode of barcodes) {
		for (let instructionLength = 1; instructionLength <= barcode.length; instructionLength++) {
			let instructionWorks = true;

			for (let i = 0; i < instructionLength; i++) {
				const uniqueColors: Set<string> = new Set();

				for (let j = 0; j <= Math.floor(barcode.length / instructionLength); j++) {
					const idx = i + j * instructionLength;
					if (idx >= barcode.length) break;

					const currentElement = barcode[i + j * instructionLength]!;
					uniqueColors.add(currentElement);
				}

				// Check for equality
				uniqueColors.delete(EMPTY_COLOR);
				if (uniqueColors.size > 1) {
					instructionWorks = false;
					break;
				}
			}

			if (instructionWorks) {
				numInstructions += instructionLength;
				break;
			}
		}

	}

	return numInstructions;
}

function part1(filePath: string){
	const barcodes = readFile(filePath);
	return solve(barcodes);
}

function part2(filePath: string){
	const barcodes = readFile(filePath);
	const combinedBarcode = barcodes.reduce((acc, cur) => acc + cur, "");
	return solve([combinedBarcode]);
}

printResults(4, false, part1, part2);