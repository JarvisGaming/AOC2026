import { readFile, splitFileInputByBlankLines, printResults } from "../../shared.ts";
import { Grid } from "./grid.ts";

/**
	For each tile, generate a set of possible traces that tile could be using reductions
	If there is only one possible option, apply it
	If there are 2+ options, skip it
	If there are 0 options, throw error

	A trace forces connections in adjacent tiles
	So "F" forces the right and bottom tiles to have traces that connect to it

	DEFINITIONS
	In-connection: Number of adjacent tiles that have traces pointing to the current tile
	Out-connection: Number of adjacent tiles this trace connects to (always 2)
	Possible in-connections: Number of adjacent tiles that don't block connection to the current tile
	Possible out-connections: Number of adjacent tiles that we can potentially connect to from the current tile
	(Note that possible in-connections === possible out-connections)


	While the board is not solved:
	Generate the list of possible tiles for each trace space ("empty space")

	This is reduced using: 
		2 in / out connection rule to insta-solve (turning it into a filled space, with 0 possible tiles left); 
		based on surrounding traces pointing / not pointing to it

	Eliminate traces using: Single step proof by contradiction
		Force loop to close early (because another tile has 2-connection rule)
		-> Keep track of connected components using a two way map? (tile location <-> group ID)
		Impossible to fill in tile (tile has forced 1 / 3 connections etc) - i think this state would be impossible, if we always run the higher priority reduction rules first 

	Currently this is sufficient to fully solve the sample puzzle

	SOLVE IT SUDOKU SOLVER STYLE
	LIST OF RULES WITH PRIORITIES
	WHEN A RULE APPLIES, RESET TO SCANNING HIGHEST PRIORITY
*/


function part1(filePath: string){
	const input = readFile(filePath);
	const grids = splitFileInputByBlankLines(input).map(board => new Grid(board));

	grids.forEach(grid => grid.solve(false));
	return grids.map(grid => grid.calculatePrintCost());
}

function part2(filePath: string){
	const input = readFile(filePath);
	const grids = splitFileInputByBlankLines(input).map(board => new Grid(board));
	
	grids.forEach(grid => grid.solve(true));
	return grids.map(grid => grid.calculatePrintCost());
}

printResults(9, true, part1, part2);