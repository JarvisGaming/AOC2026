import { readFile, printResults, setsAreEqual, sum } from "../../shared.ts";

const NUM_ROUNDS = 3;
const DISPLAY_LIMIT = 4;

const concatRe = /^\[([0-9]*)\]$/;
const multRe = /^\[\*([0-9]*)\]$/;
const divRe = /^\[\/([0-9]*)\]$/;
const arrowRe = /^\[([0-9])->([0-9])\]$/;
const octalRe = /^\[oct\]$/;
const backspaceRe = /^\[bksp\]$/;

type Button = (displayValue: number) => number;
type ButtonConstructor = (...args: string[]) => Button;

const concatPress: ButtonConstructor = (value) => (displayValue) => {
	const result = displayValue.toString() + value;
	if (result.length > DISPLAY_LIMIT) return displayValue;
	return parseInt(result);
};

const multPress: ButtonConstructor = (value) => (displayValue) => {
	const result = displayValue * parseInt(value);
	if (result.toString().length > DISPLAY_LIMIT) return displayValue;
	return result;
};

const divPress: ButtonConstructor = (value) => (displayValue) => {
	return Math.floor(displayValue / parseInt(value));
};

const arrowPress: ButtonConstructor = (fromDigit, toDigit) => (displayValue) => {
	return parseInt(displayValue.toString().replaceAll(fromDigit!, toDigit!));
};

const octalPress: ButtonConstructor = () => (displayValue) => {
	const result = displayValue.toString(8);
	if (result.length > DISPLAY_LIMIT) return displayValue;
	return parseInt(result);
};

const backspacePress: ButtonConstructor = () => (displayValue) => {
	const displayValueString = displayValue.toString();
	if (displayValueString.length <= 1) return 0;
	else return parseInt(displayValueString.slice(0, -1));
};

function parseButtons(filePath: string) {
	const buttonStrings = readFile(filePath)[0]!.split(" ");

	const buttons: Button[] = [];
	let match: RegExpMatchArray | null;

	for (const buttonString of buttonStrings) {
		/* eslint-disable no-cond-assign */
		if (match = buttonString.match(concatRe)) buttons.push(concatPress(match[1]!));
		else if (match = buttonString.match(multRe)) buttons.push(multPress(match[1]!));
		else if (match = buttonString.match(divRe)) buttons.push(divPress(match[1]!));
		else if (match = buttonString.match(arrowRe)) buttons.push(arrowPress(match[1]!, match[2]!));
		else if (buttonString.match(octalRe)) buttons.push(octalPress());
		else if (buttonString.match(backspaceRe)) buttons.push(backspacePress());
		else throw new Error(`Button not recognized: ${buttonString}`);
	}

	return buttons;
}

function solve(filePath: string, stoppingCondition: (roundResults: Set<number>[]) => boolean){
	const buttons: Button[] = parseButtons(filePath);

	// Store the results of each round
	const roundResults: Set<number>[] = [];

	// Round 0 is just the initial display value
	roundResults.push(new Set([0]));

	while (!stoppingCondition(roundResults)){
		const previousRoundNumbers = roundResults.at(-1)!;
		const currentRoundNumbers: number[] = [];

		for (const displayValue of previousRoundNumbers){
			currentRoundNumbers.push(
				...buttons.flatMap(button => button(displayValue))
			);
		}

		roundResults.push(new Set(currentRoundNumbers));
	}

	const uniqueNumbers: Set<number> = new Set();
	for (const round of roundResults){
		for (const value of round) {
			uniqueNumbers.add(value);
		}
	}

	return sum(Array.from(uniqueNumbers));
}

function part1(filePath: string){
	const stoppingCondition = (roundResults: Set<number>[]) => roundResults.length > NUM_ROUNDS;
	return solve(filePath, stoppingCondition);
}

function part2(filePath: string){
	const stoppingCondition = (roundResults: Set<number>[]) => 
		roundResults.length >= 2 && setsAreEqual(roundResults.at(-2)!, roundResults.at(-1)!);
	return solve(filePath, stoppingCondition);
}

printResults(5, true, part1, part2);