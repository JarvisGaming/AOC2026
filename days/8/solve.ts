import assert from "assert";
import { readFile, printResults } from "../../shared.ts";

function getInput(filePath: string) {
	const input = readFile(filePath);
	assert(input.length === 3);

	const seedRe = /^Seed: ([\s\S]+)$/;
	const startRe = /^Password start: ([0-9]+)$/;
	const lengthRe = /^Password length: ([0-9]+)$/;

	/* eslint-disable @typescript-eslint/no-non-null-asserted-optional-chain */
	const seed: string = input[0]?.match(seedRe)?.at(1)!;
	const start: number = parseInt(input[1]?.match(startRe)?.at(1)!);
	const length: number = parseInt(input[2]?.match(lengthRe)?.at(1)!);
	return { seed, start, length };
}

function solve(filePath: string, startOffset: number){
	/**
		 Ignore the content of the seed S[1...n] itself. If we can map any arbitrary index back to an index in [1...n] then we've solved the problem

		Let the expanded string be S[1...inf]
		1. From S[9], we are in stepCount = 4. So S[9] got its value from S[4+3] = S[7]
		2. From S[7], we are in stepCount = 3. So S[7] got its value from S[3+1] = S[4]
		3. From S[4], we are in stepCount = 2. So S[4] got its value from S[2+1] = S[3]
		4. From S[3], we are in stepCount = 1. So S[2] got its value from S[1+0] = S[1] (base case)

		=== Find stepCount x, given index i ===
		Each stepCount group forms triangle numbers. Let the initialSeedLength be ISL.
		The 1st triangle number encompasses S[ISL+1]
		The 2nd triangle number encompasses S[ISL+2...ISL+3]
		The 3nd triangle number encompasses S[ISL+4...ISL+6]

		The nth triangle number encompasses S[ISL + (n-1)th triangle number ... ISL + nth triangle number] = S[ISL + ((n-1)n/2 + 1) ... ISL + (n(n+1)/2)]
		So an index i is in the nth triangle number range if:
		ISL + ((n-1)n/2 + 1) <= i <= ISL + (n(n+1)/2)

		Making n the subject:
		n <= (1/2) * (1 + sqrt(1 - 4(2 - 2i - 2*ISL)))
		AND
		n >= (1/2) * (-1 + sqrt(1 - 4(2ISL - 2i)))

		Since n has only 1 possible answer, and it's a positive integer:
		n = floor[(1/2) * (1 + sqrt(1 - 4(2 - 2i - 2*ISL)))]
		OR
		n = ceil[(1/2) * (-1 + sqrt(1 - 4(2ISL - 2i)))] (use this one because easier)
	*/

	const input = getInput(filePath);
	const { seed, length } = input;
	let { start } = input;
	start += startOffset;

	const offsets = [...Array(length).keys()];
	const endingIndexes = offsets.map(offset => start + offset);
	const referencedSeedIndexes = endingIndexes.map(endingIndex => rec(seed.length, endingIndex));

	// Question assumes 1-indexes, so need to adjust indexes
	return referencedSeedIndexes.map(idx => seed[idx-1]).join("");
}

// WIP: just use a loop	
function rec(initialSeedLength: number, currentIndex: number): number {
	if (currentIndex <= initialSeedLength) return currentIndex;

	// ceil[(1/2) * (-1 + sqrt(1 - 4(2ISL - 2i)))] 
	const stepCount = Math.ceil((1/2) * (-1 + Math.sqrt(1 - 4 * (2 * initialSeedLength - 2 * currentIndex))));
	// ISL + (n-1)th triangle number
	const groupLowerIndexBound = initialSeedLength + (stepCount - 1) * stepCount / 2 + 1;

	const indexInGroup = currentIndex - groupLowerIndexBound;
	const indexInReversedGroup = stepCount - 1 - indexInGroup;
	return rec(initialSeedLength, stepCount + indexInReversedGroup);
}

function part1(filePath: string){
	return solve(filePath, 0);
}

function part2(filePath: string){
	return solve(filePath, 100000000000000);
}

printResults(8, true, part1, part2);