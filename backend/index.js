const http = require("http");

const PORT = 3000;

const server = http.createServer((req, res) => {
	res.setHeader("Access-Control-Allow-Origin", "*");
	res.setHeader(
		"Access-Control-Allow-Methods",
		"GET, POST, PUT, DELETE, OPTIONS",
	);
	res.setHeader("Access-Control-Allow-Headers", "Content-Type");

	res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" });

	res.end("Hello World");
});

server.listen(PORT, () => {
	console.log(`Server is listening on port ${PORT}`);
});
