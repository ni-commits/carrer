async function main() {
  try {
    const res = await fetch('http://localhost:3000/api/trpc/jobs.list?batch=1&input=%7B%220%22%3A%7B%7D%7D');
    const json = await res.json();
    console.log('jobs.list response:', JSON.stringify(json, null, 2));
  } catch (err) {
    console.error('Error fetching jobs:', err);
  }
}

main();
