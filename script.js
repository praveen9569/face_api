// load all face-api models first
async function startFace() {
  await faceapi.nets.tinyFaceDetector.loadFromUri('/models')
  await faceapi.nets.faceLandmark68Net.loadFromUri('/models')
  await faceapi.nets.faceRecognitionNet.loadFromUri('/models')
  await faceapi.nets.faceExpressionNet.loadFromUri('/models')

  // get video tag and start webcam
  const  vid =  document.getElementById('video')
  const cam =  await navigator.mediaDevices.getUserMedia(
    { video: true })
      vid.srcObject = cam

  // some vars to hold last face info
    let last_text = ""
   let last_box =  null
  let last_seen  = Date.now()

  // when video starts to play
  vid.addEventListener('play', () => {
      const can = document.getElementById('overlay')
    const ctx =  can.getContext('2d')
    const size = {
         width: vid.width, height: vid.height 
        }
    faceapi.matchDimensions(can, size)

    // repeat check every 300 ms
    setInterval(async () => {
      // detect faces + landmarks + emotions
      const all_face = await faceapi
        .detectAllFaces(vid, new faceapi.TinyFaceDetectorOptions(
            { inputSize: 320, scoreThreshold: 0.4

             }))
        .withFaceLandmarks()
        .withFaceExpressions()

    // resize result to fit video size
    const face_res = faceapi.resizeResults(all_face, size)

     // clear old drawings
    ctx.clearRect(0, 0, can.width, can.height)

      // draw box and points
      faceapi.draw.drawDetections(can, face_res)
      faceapi.draw.drawFaceLandmarks(can, face_res)

      // if at least one face found
      if (face_res.length > 0) {
        const { detection, expressions } = face_res[0]
        // pick emotion with max confidence
        const [emo, conf] = Object.entries(expressions).sort((a, b) => b[1] - a[1])[0]

        if (conf > 0.15) {
          last_text = `${emo.toUpperCase()} (${Math.round(conf * 100)}%)`
          last_box = detection.box
          last_seen = Date.now()
        }
      }

      // if no new face, keep showing old one for 2 sec
      if (last_box && last_text && Date.now() - last_seen < 2000) {
        ctx.save()
           ctx.font = 'bold 40px Arial'
         ctx.lineWidth =  5
        ctx.strokeStyle ='#000'
    ctx.fillStyle = '#ffeb3b'

        const x = last_box.x
        const y = last_box.y > 60 ? last_box.y - 20 : last_box.y + 60

        ctx.strokeText(last_text, x, y)
        ctx.fillText(last_text, x, y)
        ctx.restore()
      }
    }, 300)
  })
}


startFace()
