import { readFile, printResults } from "../../shared.ts";

type Point = { x: number, y: number };

class PointSet {
	set: Set<string>;

	constructor(points: Point[]){
		this.set = new Set(points.map(x => JSON.stringify(x)));
	}

	has(point: Point){ return this.set.has(JSON.stringify(point)); }
}

function parseMaps(input: string[]) {
	const maps: string[][] = [];

	while (input.length > 0) {
		const emptyLineIdx = input.findIndex(x => x === "");
		if (emptyLineIdx != -1) {
			const map = input.splice(0, emptyLineIdx + 1).slice(0, -1);
			maps.push(map);
		}
		else {
			maps.push(input);
			break;
		}
	}
	return maps;
}

function getPoints(map: string[]) {
	const points: Point[] = [];
	for (const [y, row] of map.entries()) {
		// string.entries is unfortunately not a thing
		[...row].forEach((char, x) => {
			if (char === "#") points.push({ x, y });
		});
	}
	// You can't do Set<Point>, Set checks for equality by object reference, not deep equality
	// const pointSet: Set<string> = new Set(points.map(x => JSON.stringify(x)));
	const pointSet: PointSet = new PointSet(points);
	return {points, pointSet};
}

function part1Impl(pointSet: PointSet, earlierPoint: Point, laterPoint: Point): boolean {
	// Idea: Get all vertices as 2d coords
	// For each pair of vertices, forming a top left and bottom right corner, check if the top right and bottom left corner exist

	const isSquare = 
		laterPoint.x > earlierPoint.x && 
		laterPoint.y > earlierPoint.y && 
		(laterPoint.x - earlierPoint.x) == (laterPoint.y - earlierPoint.y);
	if (!isSquare) return false;

	// Check if the other 2 corners exist
	const corner1: Point = { x: earlierPoint.x, y: laterPoint.y };
	const corner2: Point = { x: laterPoint.x, y: earlierPoint.y };
	return pointSet.has(corner1) && pointSet.has(corner2);
}

function part2Impl(pointSet: PointSet, earlierPoint: Point, laterPoint: Point): boolean {
	// Instead of fixing top left and bottom right corners, we fix any 2 points on the line of the square, and figure out the locations of the remaining 2 points (dx, dy)
	// Observation: On any square, there is a line going down right, otherwise the square is not rotated
	// So the initial 2 points: Horizontal, or down right. Must NOT be vertical (double count)

	// Without this, it double counts for top edge + right edge
	const isTopEdge =
		laterPoint.x > earlierPoint.x && 
		laterPoint.y >= earlierPoint.y;
	if (!isTopEdge) return false;

	// Find the other 2 corners
	let dx = laterPoint.x - earlierPoint.x;
	let dy = laterPoint.y - earlierPoint.y;

	// Pattern (getting points clockwise):
	// 1. Swap dx, dy
	// 2. Flip sign of dx
	[dx, dy] = [dy, dx];
	dx = -dx;
	const corner1: Point = { x: laterPoint.x + dx, y: laterPoint.y + dy };

	[dx, dy] = [dy, dx];
	dx = -dx;
	const corner2: Point = { x: corner1.x + dx, y: corner1.y + dy };

	return pointSet.has(corner1) && pointSet.has(corner2);
}

function iteratePointPairsInMap(map: string[], part: (pointSet: PointSet, earlierPoint: Point, laterPoint: Point) => boolean) {
	let numSquares = 0;
	const { points, pointSet } = getPoints(map);

	for (let i = 0; i < points.length; i++) {
		for (let j = i + 1; j < points.length; j++) {
			const earlierPoint = points[i]!, laterPoint = points[j]!;
			if (part(pointSet, earlierPoint, laterPoint)) numSquares++;
		}
	}

	return numSquares;
}

function solve(filePath: string, part: (pointSet: PointSet, earlierPoint: Point, laterPoint: Point) => boolean){
	const input = readFile(filePath);
	const maps: string[][] = parseMaps(input);
	return maps.map(map => iteratePointPairsInMap(map, part));
}

function part1(filePath: string){ return solve(filePath, part1Impl); }
function part2(filePath: string){ return solve(filePath, part2Impl); }

printResults(3, false, part1, part2);