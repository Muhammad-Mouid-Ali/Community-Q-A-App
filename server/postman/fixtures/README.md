# Postman upload fixtures

Files the upload requests in `Community-QA.postman_collection.json` send. Set Postman's working directory to `server/postman` so the paths `fixtures/...` resolve.

| File | Used for |
|---|---|
| `avatar.png`, `cover.png` | A valid 1x1 PNG: successful avatar and cover uploads |
| `too-large.jpg` | 2.5 MB file starting with a JPEG header: the `413` case |
| `not-an-image.txt` | A text file: the wrong-type `400` case |
| `fake-image.png` | Text renamed to `.png`: rejected by the first-bytes check (`400`) |
