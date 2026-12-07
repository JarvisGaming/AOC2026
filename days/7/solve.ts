import type { Dictionary } from "nerdamer/structures";
import { readFile, printResults } from "../../shared.ts";
import nerdamer from "nerdamer";

const atRe = /^(\S+) is at ([0-9]+),([0-9]+)$/;
const fromRe = /^(\S+) is ([-|+][0-9]+),([-|+][0-9]+) from (\S+)$/;
const betweenRe = /^(\S+) is between (\S+) and (\S+)$/;

const targetSubject1 = "SHOVEL";
const targetSubject2 = "X";

function solve(filePath: string, targetSubject: string){
	// Okay I know you're not supposed to use a general solver, and instead use a linear algebra solver
	// But I already had the equations as strings and I can't be bothered to convert everything to matrix form
	
	const input = readFile(filePath);

	const equationStrings: string[] = [];
	const subjectObjectNames: Set<string> = new Set();

	for (const line of input){
		/* eslint-disable no-cond-assign */
		let match: RegExpMatchArray | null;

		if (match = line.match(atRe)) {
			const [subject, x, y] = [match[1]!, match[2]!, match[3]!];
			equationStrings.push(`${subject}_x = ${x}`);
			equationStrings.push(`${subject}_y = ${y}`);

			subjectObjectNames.add(subject);
		}

		else if (match = line.match(fromRe)) {
			const [subject, dx, dy, object] = [match[1]!, match[2]!, match[3]!, match[4]!];
			equationStrings.push(`${subject}_x = ${object}_x + ${dx}`);
			equationStrings.push(`${subject}_y = ${object}_y + ${dy}`);

			subjectObjectNames.add(subject).add(object);
		}

		else if (match = line.match(betweenRe)) {
			const [subject, object1, object2] = [match[1]!, match[2]!, match[3]!];
			equationStrings.push(`${subject}_x = (${object1}_x + ${object2}_x) / 2`);
			equationStrings.push(`${subject}_y = (${object1}_y + ${object2}_y) / 2`);

			subjectObjectNames.add(subject).add(object1).add(object2);
		}

		else throw new Error(`Instruction can't be parsed: ${line}`);
	}

	if (!subjectObjectNames.has(targetSubject))
		return `targetSubject ${targetSubject} is not in the input file!`;

	const variableNames = Array.from(subjectObjectNames).flatMap(name => [`${name}_x`, `${name}_y`]);
	const solutionVector = nerdamer.solveSystem(equationStrings, variableNames);
	const solutionDict = solutionVector.elements[0] as Dictionary;

	const targetX = solutionDict.get(`${targetSubject}_x`)!.text();
	const targetY = solutionDict.get(`${targetSubject}_y`)!.text();
	return `x: ${targetX}, y: ${targetY}`;
}

function part1(filePath: string){
	return solve(filePath, targetSubject1);
}

function part2(filePath: string){
	return solve(filePath, targetSubject2);
}

printResults(7, true, part1, part2);