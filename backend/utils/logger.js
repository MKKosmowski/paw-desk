// Wypisuje jedną linię JSON. Na produkcji Docker przesyła ją do Filebeata,
// a stamtąd trafia do Elasticsearch (podgląd w Kibanie).
function info(message, fields) {
    console.log(JSON.stringify({
        time: new Date().toISOString(),
        level: "info",
        message,
        ...fields,
    }));
}

function error(message, err) {
    console.error(JSON.stringify({
        time: new Date().toISOString(),
        level: "error",
        message,
        error: err instanceof Error ? err.message : String(err),
        stack: err instanceof Error ? err.stack : undefined,
    }));
}

module.exports = {info, error};
