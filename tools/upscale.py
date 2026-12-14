"""Make a small picture (a phone screenshot, an Instagram post) big enough to print, with AI.

    python3 tools/upscale.py ~/Downloads/post.png
    python3 tools/add_poster.py ~/Downloads/post-4x.png --slug <slug> --replace     (or as a new poster)

It enlarges the picture 4 times with Real-ESRGAN (the free "x4plus" model), which redraws ink lines and
edges sharply instead of blowing up the blur. A 1024 px picture becomes 4096 px: about 350 dpi on a
30 cm print. It runs on this computer: nothing is uploaded and nothing is paid for. It takes a few
minutes per picture.

- Bigger inputs are first shrunk to 1024 px (--size). Screenshots are blurrier than their pixel count
  suggests, and the model works best on pictures that are sharp at their own size.
- The first run downloads the model (64 MB) from the Real-ESRGAN project on GitHub into tools/.models/.
- The result is the AI's best guess at the detail, so an original high-resolution file is still better
  when there is one.

Needs:  pip3 install pillow numpy onnx onnxruntime
"""
import argparse
import collections
import hashlib
import pickle
import sys
import time
import urllib.request
import zipfile
from pathlib import Path

try:
    import numpy as np
    import onnx
    import onnxruntime as ort
    from onnx import TensorProto, helper, numpy_helper
    from PIL import Image, ImageOps
except ImportError:
    sys.exit("Missing packages. Run: pip3 install pillow numpy onnx onnxruntime")

MODELS = Path(__file__).resolve().parent / ".models"
URL = "https://github.com/xinntao/Real-ESRGAN/releases/download/v0.1.0/RealESRGAN_x4plus.pth"
SHA256 = "4fa0d38905f75ac06eb49a7951b426670021be3018265fd191d2125df9d682f1"
SCALE = 4


def load_weights(path):
    """Reads PyTorch weights without PyTorch. Only plain tensors and dicts are allowed in the file."""
    z = zipfile.ZipFile(path)
    prefix = z.namelist()[0].split("/")[0]
    dtypes = {"FloatStorage": np.float32, "HalfStorage": np.float16}

    class Storage:
        def __init__(self, kind, key):
            self.kind, self.key = kind, key

    def rebuild(storage, offset, size, stride, *_):
        arr = np.frombuffer(z.read(f"{prefix}/data/{storage.key}"), dtype=dtypes[storage.kind])
        view = np.lib.stride_tricks.as_strided(arr[offset:], shape=tuple(size), strides=[s * arr.itemsize for s in stride])
        return view.astype(np.float32).copy()

    class Unpickler(pickle.Unpickler):
        def find_class(self, module, name):
            if (module, name) == ("collections", "OrderedDict"):
                return collections.OrderedDict
            if (module, name) == ("torch._utils", "_rebuild_tensor_v2"):
                return rebuild
            if module == "torch" and name in dtypes:
                return name
            raise pickle.UnpicklingError(f"unexpected {module}.{name} in the model file")

        def persistent_load(self, pid):
            return Storage(pid[1], pid[2])

    obj = Unpickler(z.open(f"{prefix}/data.pkl")).load()
    return obj.get("params_ema") or obj.get("params") or obj


def build_onnx(sd):
    """Real-ESRGAN's RRDBNet as an ONNX graph, so it runs with onnxruntime instead of PyTorch."""
    nodes, inits, n = [], [], [0]

    def name(p):
        n[0] += 1
        return f"{p}{n[0]}"

    def const(nm, v):
        inits.append(numpy_helper.from_array(np.asarray(v, np.float32), nm))
        return nm

    def op(kind, inputs, **attrs):
        out = name(kind)
        nodes.append(helper.make_node(kind, inputs, [out], **attrs))
        return out

    def conv(x, key):
        w, b = const(key + ".w", sd[key + ".weight"]), const(key + ".b", sd[key + ".bias"])
        return op("Conv", [x, w, b], pads=[1, 1, 1, 1], kernel_shape=[3, 3])

    lrelu = lambda x: op("LeakyRelu", [x], alpha=0.2)
    k = const("k02", 0.2)
    up2 = const("up2", [1, 1, 2, 2])
    blocks = 1 + max(int(key.split(".")[1]) for key in sd if key.startswith("body."))

    feat = conv("input", "conv_first")
    x = feat
    for i in range(blocks):
        block_in = x
        for r in (1, 2, 3):
            p, rin, outs = f"body.{i}.rdb{r}", x, []
            for c in range(1, 5):
                outs.append(lrelu(conv(op("Concat", [rin] + outs, axis=1) if outs else rin, f"{p}.conv{c}")))
            x5 = conv(op("Concat", [rin] + outs, axis=1), f"{p}.conv5")
            x = op("Add", [op("Mul", [x5, k]), rin])
        x = op("Add", [op("Mul", [x, k]), block_in])
    f = op("Add", [feat, conv(x, "conv_body")])
    for key in ("conv_up1", "conv_up2"):
        up = op("Resize", [f, "", up2], mode="nearest", coordinate_transformation_mode="asymmetric", nearest_mode="floor")
        f = lrelu(conv(up, key))
    out = conv(lrelu(conv(f, "conv_hr")), "conv_last")
    nodes.append(helper.make_node("Clip", [out, const("lo", 0.0), const("hi", 1.0)], ["output"]))
    graph = helper.make_graph(
        nodes, "realesrgan", [helper.make_tensor_value_info("input", TensorProto.FLOAT, [1, 3, "h", "w"])],
        [helper.make_tensor_value_info("output", TensorProto.FLOAT, [1, 3, "H", "W"])], inits)
    model = helper.make_model(graph, opset_imports=[helper.make_opsetid("", 17)])
    model.ir_version = 8
    return model


def model_path():
    MODELS.mkdir(exist_ok=True)
    onnx_file = MODELS / "RealESRGAN_x4plus.onnx"
    if onnx_file.exists():
        return onnx_file
    pth = MODELS / "RealESRGAN_x4plus.pth"
    if not pth.exists():
        print("Downloading the Real-ESRGAN model (64 MB, once)...")
        urllib.request.urlretrieve(URL, pth)
    if hashlib.sha256(pth.read_bytes()).hexdigest() != SHA256:
        pth.unlink()
        sys.exit("The downloaded model file isn't the expected one, so it was deleted. Try again later.")
    onnx.save(build_onnx(load_weights(pth)), onnx_file)
    return onnx_file


def upscale(im, session, tile=256, pad=12):
    x = np.asarray(im, dtype=np.float32) / 255.0
    h, w, _ = x.shape
    out = np.zeros((h * SCALE, w * SCALE, 3), np.float32)
    tiles = [(y0, x0) for y0 in range(0, h, tile) for x0 in range(0, w, tile)]
    for i, (y0, x0) in enumerate(tiles, 1):
        y1, x1 = min(y0 + tile, h), min(x0 + tile, w)
        ya, xa, yb, xb = max(0, y0 - pad), max(0, x0 - pad), min(h, y1 + pad), min(w, x1 + pad)
        part = np.ascontiguousarray(x[ya:yb, xa:xb].transpose(2, 0, 1)[None])
        r = session.run(None, {"input": part})[0][0].transpose(1, 2, 0)
        oy, ox = (y0 - ya) * SCALE, (x0 - xa) * SCALE
        out[y0 * SCALE:y1 * SCALE, x0 * SCALE:x1 * SCALE] = r[oy:oy + (y1 - y0) * SCALE, ox:ox + (x1 - x0) * SCALE]
        print(f"\r  {i} of {len(tiles)} pieces", end="", flush=True)
    print()
    return Image.fromarray((out * 255.0 + 0.5).clip(0, 255).astype(np.uint8))


def main():
    ap = argparse.ArgumentParser(description="Enlarge a picture 4x with AI so it prints sharply.")
    ap.add_argument("image", help="the picture to enlarge (jpg, png or webp)")
    ap.add_argument("--out", help="where to save the result (default: <name>-4x.png next to the picture)")
    ap.add_argument("--size", type=int, default=1024, help="shrink bigger pictures to this many px first (default 1024)")
    a = ap.parse_args()

    src = Path(a.image)
    im = ImageOps.exif_transpose(Image.open(src))
    if im.mode in ("RGBA", "LA", "P"):
        im = im.convert("RGBA")
        paper = Image.new("RGB", im.size, (255, 255, 255))
        paper.paste(im, mask=im.getchannel("A"))
        im = paper
    im = im.convert("RGB")
    if max(im.size) > a.size:
        im.thumbnail((a.size, a.size), Image.LANCZOS)
    opts = ort.SessionOptions()
    session = ort.InferenceSession(str(model_path()), opts, providers=["CPUExecutionProvider"])
    print(f"Enlarging {src.name} from {im.size[0]} x {im.size[1]} px to {im.size[0] * SCALE} x {im.size[1] * SCALE} px...")
    t0 = time.time()
    big = upscale(im, session)
    out = Path(a.out) if a.out else src.with_name(src.stem + "-4x.png")
    big.save(out)
    print(f"Done in {time.time() - t0:.0f} s: {out}")


if __name__ == "__main__":
    main()
