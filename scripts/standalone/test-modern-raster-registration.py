#!/usr/bin/env python3
"""Smoke-test the raster witness with seeded positive and negative controls."""
from importlib.util import module_from_spec, spec_from_file_location
from pathlib import Path

import numpy as np

spec=spec_from_file_location("raster",Path(__file__).with_name("measure-modern-raster.py"))
raster=module_from_spec(spec)
spec.loader.exec_module(raster)

rng=np.random.default_rng(2026)
ink=rng.normal(0,20,(20,70))
web=np.zeros((300,320))
web[120:140,100:170]=ink
box=(100/6,120/6,70/6,20/6)


def placed(*positions):
    pdf=np.zeros_like(web)
    for dx,dy in positions:
        pdf[120+dy:140+dy,100+dx:170+dx]=ink
    return pdf


assert raster.measure(web,placed((0,0)),box)["status"]=="pass"
moved=raster.measure(web,placed((12,-18)),box)
assert moved["status"]=="offset" and moved["dx_mm"]==2 and moved["dy_mm"]==-3
assert raster.measure(web,placed(),box)["status"]=="low-confidence"
assert raster.measure(web,placed((0,0)),(100/6,120/6,70/6,1/6))["status"]=="low-texture"
assert raster.measure(web,placed((-75,0)),box)["status"]=="offset"
assert raster.measure(web,placed((-80,0),(20,0)),box)["status"]=="ambiguous-match"
print("PASS: aligned, shifted, missing, low-texture and duplicate-raster witnesses")
