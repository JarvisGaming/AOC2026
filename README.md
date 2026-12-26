# Advent of Code 2026
My solutions for [Advent of Code 2026](https://adventofcode.com/2026), written in Typescript.

To run the code for a particular day:
1. Run `npm ci` from the root directory.

2. Get your inputs from the website, and put them in the folder corresponding to the day. The puzzle input is named `input.txt`, and the sample input is named `sample1.txt`. 

	If parts 1 and 2 provide different sample inputs, then name the inputs `sample1.txt` and `sample2.txt` instead.

	Example:
	```
	days
	└── 1
		├── input.txt
		├── sample1.txt
		└── solve.ts
	```

	You can omit the sample file or the puzzle input file, if you don't want those to be ran.

3. [Install node](https://nodejs.org/en/download) if you don't have it. Run `node days/<day number>/solve.ts` from the root directory, e.g. `node days/12/solve.ts`