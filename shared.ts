import fs from "node:fs";

/**
 * @param filePath The path of the file to be read.
 * @returns The input text file as an array, broken by newlines.
 */
export function readFile(filePath: string){
	return fs.readFileSync(filePath, "utf8").split("\r\n");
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

	if (fs.existsSync(part1SampleFilePath)) console.log(`Part 1 (sample): ${part1(part1SampleFilePath)}`);
	if (fs.existsSync(inputFilePath)) console.log(`Part 1 (actual): ${part1(inputFilePath)}`);

	if (fs.existsSync(part2SampleFilePath)) console.log(`Part 2 (sample): ${part2(part2SampleFilePath)}`);
	if (fs.existsSync(inputFilePath)) console.log(`Part 2 (actual): ${part2(inputFilePath)}`);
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