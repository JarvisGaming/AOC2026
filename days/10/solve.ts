import { readFile, splitFileInputByBlankLines, printResults } from "../../shared.ts";

const ROBOT = "@";
const SHELTER = "S";
const WALL = "#";
const PATH = ".";

function part1(filePath: string){
	const input = readFile(filePath);
	const regions = splitFileInputByBlankLines(input);

	// BFS every robot and win
	
	return;
}

function part2(filePath: string){
	// Prediction: If you moved all bots simultaneously, what's the number of moves
	// Each unique state is defined by: Set(location of every robot)
	// We record the minimum number of steps to reach that state

	// Keep track of the set of visited states
	// If we reach the same state as before with a lower step count, update the minimum step count
	// If we reach with a higher step count, ignore

	return;
}

printResults(10, true, part1, part2);