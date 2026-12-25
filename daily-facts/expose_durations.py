"""Add Kokoro's internal phoneme durations as a model output, so captions follow the real speech timing."""
import sys

import onnx
from onnx import TensorProto, helper

source, target = sys.argv[1:]
model = onnx.load(source)
model.graph.node.append(
    helper.make_node("Cast", ["/encoder/Clip_output_0"], ["duration"], to=TensorProto.INT64)
)
model.graph.output.append(helper.make_tensor_value_info("duration", TensorProto.INT64, None))
onnx.save(model, target)
