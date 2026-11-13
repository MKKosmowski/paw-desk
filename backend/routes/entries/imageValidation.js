const MAX_IMAGE_SIZE = 2 * 1024 * 1024; // 2 MB
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

// Typ obrazu rozpoznajemy po pierwszych bajtach pliku, a nie po nazwie ani nagłówku.
// Zwraca {mimeType, extension} albo {message} (jak validateEntryData).
function validateImage(body) {
    if (!Buffer.isBuffer(body) || body.length === 0) {
        return {message: "Wybierz plik PNG lub JPEG"};
    }
    if (body.length > MAX_IMAGE_SIZE) {
        return {message: "Obraz może mieć maksymalnie 2 MB"};
    }
    if (body.subarray(0, 8).equals(PNG_SIGNATURE)) {
        return {mimeType: "image/png", extension: ".png"};
    }
    // JPEG zaczyna się od FF D8 FF
    if (body.length >= 3 && body[0] === 0xff && body[1] === 0xd8 && body[2] === 0xff) {
        return {mimeType: "image/jpeg", extension: ".jpg"};
    }
    return {message: "Dozwolone są tylko obrazy PNG i JPEG"};
}

module.exports = {validateImage, MAX_IMAGE_SIZE};
