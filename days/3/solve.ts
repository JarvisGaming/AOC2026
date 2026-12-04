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

function isTopEdgeHorizontal(earlierPoint: Point, laterPoint: Point): boolean {
	return laterPoint.x > earlierPoint.x && laterPoint.y == earlierPoint.y;
}

function isTopEdgeHorizontalOrSlanted(earlierPoint: Point, laterPoint: Point): boolean {
	return laterPoint.x > earlierPoint.x && laterPoint.y >= earlierPoint.y;
}

function squareIsInSet(pointSet: PointSet, earlierPoint: Point, laterPoint: Point, topEdgeCheck: (a: Point, b: Point) => boolean){
	// Given the 2 vertices on the top (right) edge of the square, 
	// calculate where the remaining 2 vertices would be if it were to form a square

	// We must only care about cases where the 2 points form a top (right) edge,
	// otherwise we will double count. Note that we literally can't count the bottom edge of a square,
	// since we calculate the remaining vertices clockwise. 

	// Part 2: So if the 2 points form a downwards slanting line,
	// then that is necessarily the top edge of a square

	// Without this, it double counts
	if (!topEdgeCheck(earlierPoint, laterPoint)) return false;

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
};

function iteratePointPairsInMap(map: string[], topEdgeCheck: (a: Point, b: Point) => boolean) {
	let numSquares = 0;
	const { points, pointSet } = getPoints(map);

	for (let i = 0; i < points.length; i++) {
		for (let j = i + 1; j < points.length; j++) {
			const earlierPoint = points[i]!, laterPoint = points[j]!;
			if (squareIsInSet(pointSet, earlierPoint, laterPoint, topEdgeCheck)) numSquares++;
		}
	}

	return numSquares;
}

function solve(filePath: string, topEdgeCheck: (a: Point, b: Point) => boolean){
	const input = readFile(filePath);
	const maps: string[][] = parseMaps(input);
	return maps.map(map => iteratePointPairsInMap(map, topEdgeCheck));
}

function part1(filePath: string){ return solve(filePath, isTopEdgeHorizontal); }
function part2(filePath: string){ return solve(filePath, isTopEdgeHorizontalOrSlanted); }

printResults(3, false, part1, part2);