import { readFile, splitFileInputByBlankLines, printResults, type Point, PointSet, walkInDirection, Direction } from "../../shared.ts";
import { ALL_DIRECTIONS } from "../../shared.ts";
import { MinPriorityQueue } from "@datastructures-js/priority-queue";

const ROBOT = "@";
const SHELTER = "S";
const WALL = "#";

/**
 * A collection of robot locations
 */
type State = Point[];

class Grid {
	subgrids: Subgrid[] = [];

	constructor(grid: string[]){
		const gridArray: string[][] = grid.map(row => row.split(""));
		const startingLocations: Point[] = [];
		const endingLocations: Point[] = [];

		for (let x = 0; x < gridArray[0]!.length; x++){
			for (let y = 0; y < gridArray.length; y++){
				const currentTile = gridArray![y]![x];
				if (currentTile === ROBOT) startingLocations.push({x, y});
				else if (currentTile === SHELTER) endingLocations.push({x, y});
			}
		}

		const zipped: [startLocation: Point, endLocation: Point][] = startingLocations.map((value, index) => [value, endingLocations[index]!]);
		for (const [startingLocation, endingLocation] of zipped){
			const startingX = startingLocation.x - 1;
			const endingX = endingLocation.x + 1;
			this.subgrids.push(new Subgrid(
				grid.map(row => row.slice(startingX, endingX + 1)),
			));
		}
	}

	solveBFS(){
		const minSteps = this.subgrids.map(subgrid => subgrid.solveBFS());
		return minSteps.reduce((acc, cur) => acc + cur, 0);
	}

	private calculateAStarHeuristicCost(currentState: State){
		// Max of BFS path of all subgrids?
		// PRE COMPUTE ALL BFS PATH VALUES AT EVERY LOCATION FOR EACH SUBGRID
		this.subgrids.forEach(subgrid => {
			if (!subgrid.minPathCostCache) subgrid.constructMinPathCostCache();
		});
		const bfsCosts = this.subgrids.map((subgrid, index) => {
			const robotLocation = currentState[index]!;
			return subgrid.minPathCostCache![JSON.stringify(robotLocation)]!;
		});
		const heuristicCost = Math.max(...bfsCosts);

		return heuristicCost;
	}

	private areStatesEqual(state1: State, state2: State){
		if (state1.length != state2.length)
			throw new Error(`States being compared are of different lengths: ${state1} vs ${state2}`);
		
		return state1.every((point1, index) => {
			const point2 = state2[index]!;
			return point1.x === point2.x && point1.y === point2.y;
		});
	}

	groupSolveAStar(){
		const startingState = this.subgrids.map(subgrid => subgrid.startLocation);
		const endingState = this.subgrids.map(subgrid => subgrid.endLocation);

		type StepInfo = {
			state: State,
			pathCost: number,
			totalCost: number,
		};
		const queue = new MinPriorityQueue<StepInfo>(a => a.totalCost);
		queue.enqueue({
			state: startingState,
			pathCost: 0,
			totalCost: this.calculateAStarHeuristicCost(startingState),
		});

		// stringified state => minNumSteps to reach this state
		const minPathCosts: Record<string, number> = {};
		minPathCosts[JSON.stringify(startingState)] = 0;

		while (queue.size() > 0){
			const currentStepInfo = queue.dequeue()!;

			// We reached the end state (need to check if cheapest)
			if (this.areStatesEqual(currentStepInfo.state, endingState))
				return currentStepInfo.totalCost;  // The heuristic cost is 0, so it's fine

			// Check visited to see whether we have the cheaper PATH cost
			const originalPathCost = minPathCosts[JSON.stringify(currentStepInfo.state)];
			if (originalPathCost && currentStepInfo.pathCost >= originalPathCost) continue;
			minPathCosts[JSON.stringify(currentStepInfo.state)] = currentStepInfo.pathCost;

			// Walk in all 4 directions
			const zipped: [Subgrid, robotLocation: Point][] = this.subgrids.map((subgrid, index) => [subgrid, currentStepInfo.state[index]!]);

			const newStepInfos: StepInfo[] = ALL_DIRECTIONS.map(dir => {
				const newState = zipped.map(([subgrid, robotLocation]) => {
					return subgrid.simulateMove(robotLocation, dir);
				});

				const newPathCost = currentStepInfo.pathCost + 1;
				return {
					state: newState,
					pathCost: newPathCost,
					totalCost: newPathCost + this.calculateAStarHeuristicCost(newState),
				};
			});

			for (const stepInfo of newStepInfos)
				queue.enqueue(stepInfo);
		}

		console.log(minPathCosts);
		throw new Error("End state not reached!");
	}
}

class Subgrid {
	board: string[];
	startLocation: Point;
	endLocation: Point;
	minPathCostCache: Record<string, number> | null = null;

	constructor(board: string[]){
		this.board = board;
		for (let x = 0; x < this.board[0]!.length; x++){
			for (let y = 0; y < this.board.length; y++){
				const currentTile = this.board![y]![x];
				if (currentTile === ROBOT) this.startLocation = {x,y};
				else if (currentTile === SHELTER) this.endLocation = {x,y};
			}
		}

		// @ts-expect-error: Intentional safeguard
		if (this.startLocation === undefined) throw new Error("");

		// @ts-expect-error: Intentional safeguard
		if (this.endLocation === undefined) throw new Error("");
	}

	/**
	 * @returns Minimum number of steps to reach
	 */
	solveBFS(startLocation: Point = this.startLocation): number{
		// Location (stringified) -> shortest distance needed to reach that point
		const visited: PointSet = new PointSet();
		const nextToProcess: [Point, numStepsToReachHere: number][] = [[startLocation, 0]];

		while (nextToProcess.length > 0){
			const [currentLocation, numSteps] = nextToProcess.shift()!;

			// Already visited
			if (visited.has(currentLocation)) continue;
			visited.add(currentLocation);

			// Reached the end
			if (currentLocation.x === this.endLocation.x && currentLocation.y === this.endLocation.y){
				return numSteps;
			}

			// new locations in 4 locations, with +1 to num steps
			let newLocationsWithStepCounts: [Point, number][] = ALL_DIRECTIONS.map(dir => [walkInDirection(currentLocation, dir), numSteps + 1]);
			newLocationsWithStepCounts = newLocationsWithStepCounts.filter(
				([loc, _]) => this.board[loc.y]![loc.x]! != WALL
			);
			nextToProcess.push(...newLocationsWithStepCounts);
		}

		console.log(visited);
		throw new Error("End location not reached!");
	}

	simulateMove(oldLocation: Point, dir: Direction){
		const newLocation = walkInDirection(oldLocation, dir);
		if (this.board[newLocation.y]![newLocation.x]! === WALL) return oldLocation;
		return newLocation;
	}

	constructMinPathCostCache(){
		const locationsToCompute: Point[] = [];
		const cache: Record<string, number> = {};

		for (let y = 0; y < this.board.length; y++){
			for (let x = 0; x < this.board[0]!.length; x++){
				if (this.board[y]![x]! != WALL) locationsToCompute.push({x,y});
			}
		}

		for (const loc of locationsToCompute){
			cache[JSON.stringify(loc)] = this.solveBFS(loc);
		}

		this.minPathCostCache = cache;
	}
}

function parseGrids(filePath: string){
	const input = readFile(filePath);
	const gridsInput = splitFileInputByBlankLines(input);
	const grids: Grid[] = gridsInput.map(gridInput => new Grid(gridInput));
	return grids;
}

function part1(filePath: string){
	const grids = parseGrids(filePath);
	const minSteps = grids.map(grid => grid.solveBFS());
	return minSteps.reduce((acc, cur) => acc * cur, 1);
}

function part2(filePath: string){
	const grids = parseGrids(filePath);
	const minSteps = grids.map(grid => grid.groupSolveAStar());
	return minSteps.reduce((acc, cur) => acc * cur, 1);
}

printResults(10, true, part1, part2);