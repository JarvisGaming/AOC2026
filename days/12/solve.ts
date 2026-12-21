import { readFile, splitFileInputByBlankLines, printResults } from "../../shared.ts";
import { type RoomName, Room } from "./utils.ts";

const roomNameRe = /^Room "(.)":$/;
const NUM_RECURSIONS = 8;
const ROOM_TO_SOLVE_FOR = "T";

function part1(filePath: string){
	// Every room deployed in mundane mode has a single opening along each of its four outer walls; these act as doorways through which adjacent rooms can be accessed.
	// So if we recurse once, we get 5 openings in each direction
	// If we recurse 8 times, we have 390625 openings in each direction

	// For each grid, store shortest paths between every entry point to every exit point (e.g. top -> bottom), not just left to right, because those paths may be necessary. Even right to left?
	// Start by storing mundane. Then store recurse once, then twice... up to 8 times (answer)

	// DP? We don't have to track each individual entrance of the full map. Because there are many repeating combinations
	// Starting from recurse once, we only need to calculate all unique map adjacencies in all directions, from all entrance directions (12 * num room templates)

	// Then on recurse twice, do the same thing, but with numbers from the recurse once scenario



	// Observation: Each room (mundane) has one entrance in each direction, directly in the center of the wall
	// => Rooms in mundane connect perfectly with each other 
	// (not necessarily no dead end when entering from some direction)
	// => you can't enter rooms from some directions => prune
	
	// Observation: For most mundane non-recursed maps, they only have 1 / no possible paths

	// Problem: The recursed boards don't just have 1 exit in all directions, they have many
	// So need to deal with this with it exploding exponentially
	// You can view each 1st order recurse board as a graph, where the edges are fucked and its values depend on which way you bend on the grid (simple loop)

	// Expand once: 5 entraces on each side, calculate all distances
	// Expand twice: 5 once-recused entrances on each side, use prev iteration values?
	// How to define where the entry / exit points are on a recursed tile?
	// Is the idea that: As you get to the large recursed grids, most connections are just not possible? So you basically only have a few possible paths you need to process?
	// Because paths in deeper recursions should be based on connections in lower level recursions. In higher level recursions, there are more base mundane tiles, so there are more restrictions in connections, i.e. more deadends


	// Observation (input.txt; not sample.txt): Level 1 tiles have exactly one exit in each direction (in the center of the tile)
	// Hypothesis: All recursive tiles have 1 exit in each direction?

	// Right now, all level 1 rooms have an exit point facing each direction, which can connect to another exit of the level 1 grid.
	// Then, the level 2 room would have #baseSideLength entry points per direction before pruning with A*
	// Would the pruning (somehow) bring it back down to 1 exit per direction?
	// Either way I still have to write A* for pruning

	// Answer: I was right!!!

	const input = readFile(filePath);
	const schematic = splitFileInputByBlankLines(input).filter(s => s.length > 0);

	const rooms: Record<RoomName, Room> = {};

	while (schematic.length){
		const group = schematic.splice(0, 3);

		const name = group[0]![0]!.match(roomNameRe)![1]!;
		const recursive = group[1]!;
		const mundane = group[2]!;

		rooms[name] = new Room(recursive, mundane);
	}

	for (let recursionDepth = 1; recursionDepth <= NUM_RECURSIONS; recursionDepth++){
		for (const room of Object.values(rooms)){
			room.solveRecursiveLayer(rooms, recursionDepth);
		}
	}
	rooms[ROOM_TO_SOLVE_FOR]!.solveRecursiveLayer(rooms, NUM_RECURSIONS + 1);
	const distancesInFinalGrid = rooms[ROOM_TO_SOLVE_FOR]!.roomConnectivityByRecursionDepth[NUM_RECURSIONS + 1]!.undirectedDistanceMap;
	return Object.values(distancesInFinalGrid.map)[0];
}

function part2(_filePath: string){
	return "This day has no part 2.";
}

printResults(12, true, part1, part2);