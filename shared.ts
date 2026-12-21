import fs from "node:fs";

/**
 * @param filePath The path of the file to be read.
 * @returns The input text file as an array, broken by newlines.
 */
export function readFile(filePath: string){
	return fs.readFileSync(filePath, "utf8").split("\r\n");
}

export function splitFileInputByBlankLines(input: string[]): string[][]{
	const output: string[][] = [];

	while (input.length > 0) {
		const emptyLineIdx = input.findIndex(x => x === "");
		if (emptyLineIdx != -1) {
			const item = input.splice(0, emptyLineIdx + 1).slice(0, -1);
			output.push(item);
		}
		else {
			output.push(input);
			break;
		}
	}
	return output;
}

/**
 * @param day The day that the task was published on, from 1-12
 * @param bothPartSamplesIdentical Whether both part 1 and 2 of the task reuse the same sample input file
 * @param part1 Solution to part 1
 * @param part2 Solution to part 2
 */
export function printResults(day: number, bothPartSamplesIdentical: boolean, part1: (filePath: string) => unknown, part2: (filePath: string) => unknown){
	const part1SampleFileName = "sample1";
	const part2SampleFileName = bothPartSamplesIdentical ? "sample1" : "sample2";
	const inputFileName = "input";

	const pathOf = (fileName: string) => `days/${day}/${fileName}.txt`;
	const part1SampleFilePath = pathOf(part1SampleFileName);
	const part2SampleFilePath = pathOf(part2SampleFileName);
	const inputFilePath = pathOf(inputFileName);

	const startTime = Temporal.Now.instant();

	if (fs.existsSync(part1SampleFilePath)) console.log(`Part 1 (sample): ${part1(part1SampleFilePath)}`);
	if (fs.existsSync(inputFilePath)) console.log(`Part 1 (actual): ${part1(inputFilePath)}`);

	if (fs.existsSync(part2SampleFilePath)) console.log(`Part 2 (sample): ${part2(part2SampleFilePath)}`);
	if (fs.existsSync(inputFilePath)) console.log(`Part 2 (actual): ${part2(inputFilePath)}`);

	const endTime = Temporal.Now.instant();
	const duration = endTime.since(startTime).round({ smallestUnit: "microseconds", largestUnit: "seconds" });
	console.log(`Time taken: ${duration.toLocaleString("en-US")}`);
}

export function setsAreEqual<T>(set1: Set<T>, set2: Set<T>){
	return set1.size == set2.size && 
		Array.from(set1).every(x => set2.has(x));
}

export function sum(xs: number[]){
	return xs.reduce((acc, cur) => acc + cur, 0);
}

export type Point = { x: number, y: number };
export type PointDelta = { dx: number, dy: number };

export class PointSet {
	set: Set<string>;

	constructor(points?: Point[]){
		this.set = points ? new Set(points.map(x => JSON.stringify(x))) : new Set();
	}

	add(point: Point){ this.set.add(JSON.stringify(point)); }
	delete(point: Point){ this.set.delete(JSON.stringify(point)); }
	has(point: Point){ return this.set.has(JSON.stringify(point)); }

	/** NOT in-place */
	intersection(pointSet: PointSet){ 
		const p = new PointSet();
		p.set = this.set.intersection(pointSet.set); 
		return p;
	}

	/** NOT in-place */
	union(pointSet: PointSet){ 
		const p = new PointSet();
		p.set = this.set.union(pointSet.set); 
		return p;
	}

	toArray(): Point[]{
		return Array.from(this.set).map(x => JSON.parse(x));
	}

	*[Symbol.iterator](): Generator<Point, void, unknown> {
		for (const pointString of this.set){
			yield JSON.parse(pointString);
		}
	}
}

// I thought I needed this for day 2 (I did not)
class TwoWayMap<A extends string | number | symbol, B extends string | number | symbol> {
	map1: Record<A, B> = {} as Record<A, B>;
	map2: Record<B, A> = {} as Record<B, A>;

	add(a: A, b: B){
		this.map1[a] = b;
		this.map2[b] = a;
	}

	get(a: A): B;
	get(b: B): A;
	get(key: A | B): A | B {
		if (key in this.map1) return this.map1[key as A];
		else if (key in this.map2) return this.map2[key as B];
		else throw new Error("Key not found in TwoWayMap");
	}
}

export const Direction = {
	Up: "up",
	Down: "down",
	Left: "left",
	Right: "right",
} as const;
export type Direction = (typeof Direction)[keyof typeof Direction];

export function getOppositeDirection(dir: Direction): Direction {
	switch (dir) {
		case Direction.Up: return Direction.Down;
		case Direction.Down: return Direction.Up;
		case Direction.Left: return Direction.Right;
		case Direction.Right: return Direction.Left;
	}
}

export function walkInDirection(location: Point, direction: Direction): Point {
	switch (direction) {
		case Direction.Up: return { x: location.x, y: location.y - 1 };
		case Direction.Down: return { x: location.x, y: location.y + 1 };
		case Direction.Left: return { x: location.x - 1, y: location.y };
		case Direction.Right: return { x: location.x + 1, y: location.y };
	}
}

export const ALL_DIRECTIONS = [Direction.Up, Direction.Down, Direction.Left, Direction.Right];
