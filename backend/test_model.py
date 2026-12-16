
import onnxruntime as ort
import numpy as np
from PIL import Image

# Load the ONNX model
model_path = "models/deepfake_hybrid_final.onnx"

session = ort.InferenceSession(
    model_path,
    providers=["CPUExecutionProvider"]
)

# Select an image to test
image_path = "test_image.jpg"

# Load and preprocess image
image = Image.open(image_path).convert("RGB")
image = image.resize((260, 260))

image_array = np.array(image).astype(np.float32) / 255.0

# ImageNet normalization
mean = np.array([0.485, 0.456, 0.406], dtype=np.float32)
std = np.array([0.229, 0.224, 0.225], dtype=np.float32)

image_array = (image_array - mean) / std

# Convert HWC to CHW and add batch dimension
image_array = np.transpose(image_array, (2, 0, 1))
image_array = np.expand_dims(image_array, axis=0)

# Run model inference
input_name = session.get_inputs()[0].name
output = session.run(None, {input_name: image_array})

# Convert logits to probabilities
logits = output[0][0]
exp_values = np.exp(logits - np.max(logits))
probabilities = exp_values / np.sum(exp_values)

fake_probability = float(probabilities[0])
real_probability = float(probabilities[1])

print("\n--- DeepShield AI Model Test ---")
print(f"Fake probability: {fake_probability * 100:.2f}%")
print(f"Real probability: {real_probability * 100:.2f}%")

if fake_probability > real_probability:
    print("Model prediction: FAKE")
else:
    print("Model prediction: REAL")
