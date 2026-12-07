import { readFile, printResults, setsAreEqual, sum } from "../../shared.ts";

const NUM_ROUNDS = 3;
const DISPLAY_LIMIT = 4;

const concatRe = /^[0-9]*$/;
const multRe = /^\*[0-9]*$/;
const divRe = /^\/[0-9]*$/;
const arrowRe = /^[0-9]->[0-9]$/;
const octalRe = /^oct$/;
const backspaceRe = /^bksp$/;

type Button = (displayValue: number) => number;
type ButtonConstructor = (buttonString: string) => Button;

const concatPress: ButtonConstructor = (buttonString) => (displayValue) => {
	const value = parseInt(buttonString);
	const result = displayValue.toString() + value.toString();
	if (result.length > DISPLAY_LIMIT) return displayValue;
	return parseInt(result);
};

const multPress: ButtonConstructor = (buttonString) => (displayValue) => {
	const value = parseInt(buttonString.slice(1));
	const result = displayValue * value;
	if (result.toString().length > DISPLAY_LIMIT) return displayValue;
	return result;
};

const divPress: ButtonConstructor = (buttonString) => (displayValue) => {
	const value = parseInt(buttonString.slice(1));
	return Math.floor(displayValue / value);
};

const arrowPress: ButtonConstructor = (buttonString) => (displayValue) => {
	const [fromDigit, toDigit] = buttonString.split("->");
	return parseInt(
		displayValue.toString().replaceAll(fromDigit!, toDigit!)
	);
};

const octalPress: ButtonConstructor = (_buttonString) => (displayValue) => {
	const result = displayValue.toString(8);
	if (result.length > DISPLAY_LIMIT) return displayValue;
	return parseInt(result);
};

const backspacePress: ButtonConstructor = (_buttonString) => (displayValue) => {
	const displayValueString = displayValue.toString();
	if (displayValueString.length <= 1) return 0;
	else return parseInt(displayValueString.slice(0, -1));
};

function parseButtons(filePath: string) {
	const buttonStrings = readFile(filePath)[0]!
		.split(" ")
		.map(buttonString => buttonString.slice(1, -1)); // Remove the square brackets

	const buttons: Button[] = [];

	for (const buttonString of buttonStrings) {
		if (buttonString.match(concatRe)) buttons.push(concatPress(buttonString));
		else if (buttonString.match(multRe)) buttons.push(multPress(buttonString));
		else if (buttonString.match(divRe)) buttons.push(divPress(buttonString));
		else if (buttonString.match(arrowRe)) buttons.push(arrowPress(buttonString));
		else if (buttonString.match(octalRe)) buttons.push(octalPress(buttonString));
		else if (buttonString.match(backspaceRe)) buttons.push(backspacePress(buttonString));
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