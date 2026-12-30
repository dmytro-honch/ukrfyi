import { readContent } from './content.ts'

const { events, errors } = readContent(process.argv[2])
if (errors.length > 0) {
  console.error(errors.join('\n'))
  process.exitCode = 1
} else {
  console.log(`${events.length} event files are valid`)
}
