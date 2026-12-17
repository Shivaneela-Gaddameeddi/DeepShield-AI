
from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pathlib import Path
import hashlib
import uuid

from PIL.ExifTags import TAGS
import numpy as np
import onnxruntime as ort
from PIL import Image, ImageOps
import cv2

app = FastAPI(
    title="DeepShield AI",
    description="Digital Media Forensics Backend",
    version="1.0.0"
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

MAX_FILE_SIZE = 100 * 1024 * 1024  # 100 MB

ALLOWED_EXTENSIONS = {
    ".jpg": "image",
    ".jpeg": "image",
    ".png": "image",
    ".webp": "image",
    ".mp4": "video",
    ".mov": "video",
    ".avi": "video",
    ".mp3": "audio",
    ".wav": "audio"
}

UPLOAD_DIR = Path(__file__).resolve().parent / "uploads"
UPLOAD_DIR.mkdir(exist_ok=True)

def detect_faces(image_path: Path):
    try:
        image = cv2.imread(str(image_path))

        if image is None:
            return 0

        gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)

        face_detector = cv2.CascadeClassifier(
            cv2.data.haarcascades +
            "haarcascade_frontalface_default.xml"
        )

        faces = face_detector.detectMultiScale(
            gray,
            scaleFactor=1.1,
            minNeighbors=5,
            minSize=(30, 30)
        )

        return len(faces)

    except Exception as e:
        print("Face detection error:", e)
        return 0


def detect_image(image_path: Path):
    try:
        if image_model is None:
            return {
                "status": "Model unavailable",
                "verdict": None,
                "confidence": None
            }
        
        face_count = detect_faces(image_path)
        print("IMAGE DETECTION FUNCTION CALLED")
        print("FACES DETECTED:", face_count)
                # Open uploaded image
        image = Image.open(image_path)
        image = ImageOps.exif_transpose(image)
        image = image.convert("RGB")
        image = image.resize((260, 260))

        # Convert image to NumPy array
        image_array = np.array(image).astype(np.float32) / 255.0


        # ImageNet normalization
        mean = np.array([0.485, 0.456, 0.406], dtype=np.float32)
        std = np.array([0.229, 0.224, 0.225], dtype=np.float32)

        image_array = (image_array - mean) / std

        # Convert HWC to CHW
        image_array = np.transpose(image_array, (2, 0, 1))
        image_array = np.expand_dims(image_array, axis=0)

        # Run ONNX inference
        input_name = image_model.get_inputs()[0].name
        output = image_model.run(
            None,
            {input_name: image_array}
        )

        logits = output[0][0]
        print("RAW MODEL OUTPUT:", logits)
        print("MODEL INPUT SHAPE:", image_array.shape)
        print("IMAGE MODEL FUNCTION EXECUTED")

        exp_values = np.exp(logits - np.max(logits))
        probabilities = exp_values / np.sum(exp_values)

        fake_probability = float(probabilities[0])
        real_probability = float(probabilities[1])

        verdict = (
            "FAKE"
            if fake_probability > real_probability
            else "REAL"
        )

        confidence = max(fake_probability, real_probability) * 100

        return {
             "status": "completed",
             "verdict": verdict,
             "confidence": round(confidence, 2),
             "fake_probability": round(fake_probability * 100, 2),
             "real_probability": round(real_probability * 100, 2),
             "face_count": face_count,
             "face_detected": face_count > 0
        }

    except Exception as e:
        return {
            "status": "error",
            "message": str(e),
            "verdict": None,
            "confidence": None
        }

 
        

    except Exception as e:
        return {
            "status": "error",
            "message": str(e),
            "verdict": None,
            "confidence": None
        }
def detect_image_array(image_array: np.ndarray):
    try:
        if image_model is None:
            return {
                "status": "Model unavailable",
                "verdict": None,
                "confidence": None
            }

        image = Image.fromarray(image_array.astype(np.uint8)).convert("RGB")
        image = image.resize((260, 260))

        image_array = np.array(image).astype(np.float32) / 255.0

        mean = np.array([0.485, 0.456, 0.406], dtype=np.float32)
        std = np.array([0.229, 0.224, 0.225], dtype=np.float32)

        image_array = (image_array - mean) / std
        image_array = np.transpose(image_array, (2, 0, 1))
        image_array = np.expand_dims(image_array, axis=0)

        input_name = image_model.get_inputs()[0].name
        output = image_model.run(None, {input_name: image_array})

        logits = output[0][0]
        exp_values = np.exp(logits - np.max(logits))
        probabilities = exp_values / np.sum(exp_values)

        fake_probability = float(probabilities[0])
        real_probability = float(probabilities[1])

        verdict = "FAKE" if fake_probability > real_probability else "REAL"

        confidence = max(fake_probability, real_probability) * 100

        return {
            "status": "completed",
            "verdict": verdict,
            "confidence": round(confidence, 2),
            "fake_probability": round(fake_probability * 100, 2),
            "real_probability": round(real_probability * 100, 2)
        }

    except Exception as e:
        return {
            "status": "error",
            "message": str(e),
            "verdict": None,
            "confidence": None
        }

def extract_image_metadata(image_path: Path):
    try:
        metadata = {}

        with Image.open(image_path) as image:
            # Basic image information
            metadata["format"] = str(image.format)
            metadata["width"] = str(image.width)
            metadata["height"] = str(image.height)
            metadata["mode"] = str(image.mode)

            # Extract EXIF information
            exif_data = image.getexif()

            metadata["exif_available"] = (
                "Yes" if exif_data else "No"
            )

            # Camera information
            make = exif_data.get(271)
            model = exif_data.get(272)

            metadata["camera_make"] = str(make) if make else "Not available"
            metadata["camera_model"] = str(model) if model else "Not available"

            # Original capture date
            capture_date = exif_data.get(36867)

            if not capture_date:
                capture_date = exif_data.get(306)

            metadata["capture_date"] = (
                str(capture_date) if capture_date else "Not available"
            )

            # GPS metadata availability
            try:
                gps_data = exif_data.get_ifd(34853)
                metadata["gps_metadata"] = (
                    "Available" if gps_data else "Not available"
                )
            except Exception:
                metadata["gps_metadata"] = "Not available"

            # Extract remaining EXIF tags
            for tag_id, value in exif_data.items():
                tag_name = TAGS.get(tag_id, str(tag_id))

                if isinstance(value, bytes):
                    value = value.decode(
                        "utf-8",
                        errors="replace"
                    )

                metadata[tag_name] = str(value)

        return {
            "status": "completed",
            "metadata": metadata,
            "metadata_count": len(metadata)
        }

    except Exception as e:
        return {
            "status": "error",
            "message": str(e),
            "metadata": {},
            "metadata_count": 0
        }
def assess_metadata(metadata_result: dict):
    if not metadata_result or metadata_result.get("status") != "completed":
        return {
            "status": "unavailable",
            "risk_level": "unknown",
            "findings": []
        }

    metadata = metadata_result.get("metadata", {})
    findings = []

    if metadata.get("exif_available") == "No":
        findings.append({
            "finding": "EXIF metadata is missing",
            "severity": "info",
            "explanation": "The image contains no EXIF information. This can happen with screenshots, social media downloads, or edited images."
        })

    if metadata.get("camera_make") == "Not available":
        findings.append({
            "finding": "Camera make is unavailable",
            "severity": "info",
            "explanation": "Camera manufacturer information is unavailable."
        })

    if metadata.get("capture_date") == "Not available":
        findings.append({
            "finding": "Capture date is unavailable",
            "severity": "info",
            "explanation": "The original capture date could not be identified."
        })

    return {
        "status": "completed",
        "risk_level": "low" if findings else "no_obvious_issues",
        "findings": findings,
        "finding_count": len(findings)
    }

def extract_video_frames(video_path: Path, interval_seconds: int = 2):
    cap = cv2.VideoCapture(str(video_path))

    if not cap.isOpened():
        return {
            "status": "error",
            "message": "Unable to open video file",
            "frames": [],
            "frame_count": 0
        }

    fps = cap.get(cv2.CAP_PROP_FPS)
    total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))

    if not fps or fps <= 0:
        cap.release()
        return {
            "status": "error",
            "message": "Unable to determine video frame rate",
            "frames": [],
            "frame_count": 0
        }

    duration = total_frames / fps
    frame_interval = max(1, int(fps * interval_seconds))

    frames = []
    frame_number = 0

    while frame_number < total_frames:
        cap.set(cv2.CAP_PROP_POS_FRAMES, frame_number)
        success, frame = cap.read()

        if not success:
            break

        timestamp = frame_number / fps
        rgb_frame = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)

        frames.append({
            "timestamp_seconds": round(timestamp, 2),
            "frame_number": frame_number,
            "image": rgb_frame
        })

        frame_number += frame_interval

    cap.release()

    return {
        "status": "completed",
        "video_fps": round(fps, 2),
        "video_duration_seconds": round(duration, 2),
        "total_video_frames": total_frames,
        "frames": frames,
        "frame_count": len(frames)
    }
def extract_video_metadata(video_path: Path):
    try:
        cap = cv2.VideoCapture(str(video_path))

        if not cap.isOpened():
            return {
                "status": "error",
                "message": "Unable to read video metadata",
                "metadata": {}
            }

        fps = cap.get(cv2.CAP_PROP_FPS)
        total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
        width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
        height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))

        duration = total_frames / fps if fps > 0 else 0

        metadata = {
            "format": video_path.suffix.replace(".", "").upper(),
            "width": width,
            "height": height,
            "resolution": f"{width}x{height}",
            "fps": round(fps, 2),
            "duration_seconds": round(duration, 2),
            "total_frames": total_frames
        }

        cap.release()

        return {
            "status": "completed",
            "metadata": metadata
        }

    except Exception as e:
        return {
            "status": "error",
            "message": str(e),
            "metadata": {}
        }
def detect_video(video_path: Path):
    try:
        if image_model is None:
            return {
                "status": "Model unavailable",
                "verdict": None,
                "confidence": None,
                "frames": []
            }

        frame_data = extract_video_frames(video_path)

        if frame_data["status"] != "completed":
            return frame_data

        frames = frame_data["frames"]

        if not frames:
            return {
                "status": "error",
                "message": "No video frames could be extracted",
                "frames": []
            }

        frame_results = []
        fake_probabilities = []
        real_probabilities = []

        for frame in frames:
            image_result = detect_image_array(frame["image"])

            if image_result.get("status") != "completed":
                continue

            fake_probability = image_result["fake_probability"]
            real_probability = image_result["real_probability"]

            verdict = (
                "FAKE"
                if fake_probability > real_probability
                else "REAL"
            )

            confidence = max(fake_probability, real_probability)

            fake_probabilities.append(fake_probability)
            real_probabilities.append(real_probability)

            frame_results.append({
                "timestamp_seconds": frame["timestamp_seconds"],
                "frame_number": frame["frame_number"],
                "verdict": verdict,
                "confidence": confidence,
                "fake_probability": fake_probability,
                "real_probability": real_probability
            })
            if not fake_probabilities:
             return {
                "status": "error",
                "message": "No video frames could be analyzed successfully",
                "frames": []
            }
        avg_fake = sum(fake_probabilities) / len(fake_probabilities)
        avg_real = sum(real_probabilities) / len(real_probabilities)

        final_verdict = "FAKE" if avg_fake > avg_real else "REAL"
        final_confidence = max(avg_fake, avg_real)

        return {
            "status": "completed",
            "verdict": final_verdict,
            "confidence": round(final_confidence, 2),
            "fake_probability": round(avg_fake, 2),
            "real_probability": round(avg_real, 2),
            "video_fps": frame_data["video_fps"],
            "video_duration_seconds": frame_data["video_duration_seconds"],
            "total_video_frames": frame_data["total_video_frames"],
            "analyzed_frame_count": len(frame_results),
            "frames": frame_results
        }

    except Exception as e:
        return {
            "status": "error",
            "message": str(e),
            "frames": []
        }
# Load Deepfake Detection Model
MODEL_PATH = Path(__file__).resolve().parent / "models" / "deepfake_hybrid_final.onnx"
   


try:
    image_model = ort.InferenceSession(
        str(MODEL_PATH),
        providers=["CPUExecutionProvider"]
    )
    print("Deepfake image model loaded successfully")

except Exception as e:
    image_model = None
    print(f"Image model loading failed: {e}")


@app.get("/")
def home():
    return {
        "message": "Welcome to DeepShield AI",
        "status": "Backend is running"
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "application": "DeepShield AI"
    }


@app.post("/upload")
async def upload_media(file: UploadFile = File(...)):
    filename = file.filename or ""
    extension = Path(filename).suffix.lower()

    if extension not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail="Unsupported file format"
        )

    file_id = uuid.uuid4().hex
    stored_path = UPLOAD_DIR / f"{file_id}{extension}"

    sha256 = hashlib.sha256()
    file_size = 0

    try:
        with stored_path.open("wb") as destination:
            while True:
                chunk = await file.read(1024 * 1024)

                if not chunk:
                    break

                file_size += len(chunk)

                if file_size > MAX_FILE_SIZE:
                    raise HTTPException(
                        status_code=413,
                        detail="File exceeds the 100 MB limit"
                    )

                destination.write(chunk)
                sha256.update(chunk)

    except HTTPException:
        stored_path.unlink(missing_ok=True)
        raise

    finally:
        await file.close()

    if file_size == 0:
        stored_path.unlink(missing_ok=True)
        raise HTTPException(
            status_code=400,
            detail="Uploaded file is empty"
        )

    return {
        "message": "File uploaded and saved successfully",
        "file_id": file_id,
        "filename": filename,
        "media_type": ALLOWED_EXTENSIONS[extension],
        "file_size_bytes": file_size,
        "sha256": sha256.hexdigest(),
        "ai_detection": "Not connected yet"
    }


@app.post("/analyze")
async def analyze_media(file_id: str):
    file_path = None

    # Step 1: Find the uploaded file
    for path in UPLOAD_DIR.iterdir():
        if path.stem == file_id:
            file_path = path
            break

    if file_path is None:
        raise HTTPException(
            status_code=404,
            detail="Uploaded file not found"
        )

    # Step 2: Identify file information
    extension = file_path.suffix.lower()
    media_type = ALLOWED_EXTENSIONS[extension]
    file_size = file_path.stat().st_size

    # Step 3: Calculate SHA-256 fingerprint
    sha256 = hashlib.sha256()

    with file_path.open("rb") as uploaded_file:
        for chunk in iter(
            lambda: uploaded_file.read(1024 * 1024), b""
        ):
            sha256.update(chunk)

    file_hash = sha256.hexdigest()

    # Step 4: Run image AI detection and metadata extraction
    image_result = None
    video_result = None
    image_metadata = None
    video_metadata = None
    metadata_assessment = None

    if media_type == "image":
      image_result = detect_image(file_path)
      image_metadata = extract_image_metadata(file_path)
      metadata_assessment = assess_metadata(image_metadata)
    elif media_type == "video":
      video_result = detect_video(file_path)
      video_metadata = extract_video_metadata(file_path)
      

# Step 5: Determine AI detection status
    selected_result = (
        image_result if media_type == "image"
        else video_result if media_type == "video"
        else None
    )

    if selected_result and selected_result.get("status") == "completed":
        ai_status = selected_result["status"]
        deepfake_verdict = selected_result.get("verdict")
    else:
        ai_status = "Detection model not connected for this media type"
        deepfake_verdict = "Not available"


    # Step 6: Generate forensic report
    report = {
        "file_id": file_id,
        "filename": file_path.name,
        "file_extension": extension,
        "media_type": media_type,
        "file_size_bytes": file_size,
        "file_size_kb": round(file_size / 1024, 2),
        "sha256_fingerprint": file_hash,
        "file_exists": True,
        "integrity_check": "SHA-256 fingerprint generated",
        "ai_detection_status": ai_status,
        "deepfake_verdict": deepfake_verdict,
        "model_confidence": (
           selected_result.get("confidence")
           if selected_result else None
       ),
        "image_detection": image_result,
        "video_detection": video_result,
  "metadata_analysis": (
     image_metadata if media_type == "image"
     else video_metadata
),
        "metadata_assessment": metadata_assessment,
        "analysis_status": "Forensic analysis completed"
    }

    return {
        "message": "Forensic report generated successfully",
        "report": report
    }