"""Render a bounded OSM API XML extract to self-hosted PMTiles. See offline/README.md."""
import io
import math
import sys
import xml.etree.ElementTree as ET
from PIL import Image, ImageDraw, ImageFont
from pmtiles.tile import Compression, TileType, zxy_to_tileid
from pmtiles.writer import write

TILE = 256
OUTSIDE = "#dbded7"


def project(lon, lat, zoom):
    scale = TILE * 2 ** zoom
    return ((lon + 180) / 360 * scale,
            (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * scale)


def tags(element):
    return {t.attrib["k"]: t.attrib["v"] for t in element.findall("tag")}


def read_features(root):
    nodes, labels, ways = {}, [], []
    for node in root.findall("node"):
        point = float(node.attrib["lon"]), float(node.attrib["lat"])
        nodes[node.attrib["id"]] = point
        t = tags(node)
        if t.get("name") and (t.get("place") == "neighbourhood" or t.get("railway") == "station"):
            station = t.get("railway") == "station"
            labels.append((0 if station else 1, point, t["name"] + ("駅" if station else "")))
    for way in root.findall("way"):
        t = tags(way)
        points = [nodes[n.attrib["ref"]] for n in way.findall("nd") if n.attrib["ref"] in nodes]
        if len(points) < 2:
            continue
        if t.get("leisure") == "park" or t.get("landuse") in ("grass", "forest"):
            ways.append((0, points, "#c6dec3", 0))
        elif "building" in t:
            ways.append((1, points, "#ded8cd", 0))
        elif "highway" in t:
            major = t["highway"] in ("primary", "secondary", "tertiary", "trunk")
            ways.append((3 if major else 2, points, "#f8d694" if major else "#ffffff", 5 if major else 2))
        elif t.get("railway") == "rail":
            ways.append((4, points, "#aaa69e", 2))
    return sorted(ways, key=lambda way: way[0]), sorted(labels)


def render(archive, bounds, ways, labels, fontfile, town_name):
    west, south, east, north = bounds
    font = ImageFont.truetype(fontfile, 14, index=0)
    for zoom in range(14, 19):
        left, top = project(west, north, zoom)
        right, bottom = project(east, south, zoom)
        x0, y0 = int(left // TILE), int(top // TILE)
        x1, y1 = int(right // TILE), int(bottom // TILE)
        size = ((x1-x0+1)*TILE, (y1-y0+1)*TILE)
        img = Image.new("RGB", size, "#eeece4")
        draw = ImageDraw.Draw(img)

        def pixel(point):
            x, y = project(*point, zoom)
            return (round(x-x0*TILE), round(y-y0*TILE))

        for layer, points, color, width in ways:
            path = [pixel(p) for p in points]
            if width:
                draw.line(path, fill=color, width=max(1, round(width * 2 ** (zoom-16))), joint="curve")
            elif len(path) >= 3 and (layer != 1 or zoom >= 16):
                draw.polygon(path, fill=color)
        occupied = []
        for priority, point, name in labels:
            if not (west <= point[0] <= east and south <= point[1] <= north):
                continue
            pos = pixel(point)
            box = draw.textbbox(pos, name, font=font, anchor="mm", stroke_width=3)
            if any(box[0] < b[2] and box[2] > b[0] and box[1] < b[3] and box[3] > b[1] for b in occupied):
                continue
            occupied.append(box)
            draw.text(pos, name, font=font, anchor="mm", fill="#2d4850" if priority else "#943c28",
                      stroke_width=2, stroke_fill="#fffaf0")
        # OSM ways extend past the query box. Clip both geometry and labels exactly.
        clip = (*pixel((west, north)), *pixel((east, south)))
        clipped = Image.new("RGB", size, OUTSIDE)
        clipped.paste(img.crop(clip), clip)
        for x in range(x0, x1+1):
            for y in range(y0, y1+1):
                i, j = (x-x0)*TILE, (y-y0)*TILE
                buf = io.BytesIO()
                clipped.crop((i, j, i+TILE, j+TILE)).save(buf, format="PNG", optimize=True)
                archive.write_tile(zxy_to_tileid(zoom, x, y), buf.getvalue())
    header = dict(zip(("min_lon_e7", "min_lat_e7", "max_lon_e7", "max_lat_e7"),
                      [round(v*1e7) for v in bounds]))
    archive.finalize(dict(header, tile_compression=Compression.NONE, tile_type=TileType.PNG, center_zoom=16),
                     {"name": town_name, "attribution": "© OpenStreetMap contributors (ODbL 1.0)"})


if __name__ == "__main__":
    if len(sys.argv) not in (4, 5):
        sys.exit("Usage: render-town-map.py SOURCE.osm OUTPUT.pmtiles FONT [TOWN_NAME]")
    source, target, font_path = sys.argv[1:4]
    name = sys.argv[4] if len(sys.argv) == 5 else "Nakazakicho"
    xml = ET.parse(source).getroot()
    bbox = xml.find("bounds").attrib
    bounds = [float(bbox[key]) for key in ("minlon", "minlat", "maxlon", "maxlat")]
    if len(sys.argv) == 4 and bounds != [135.499, 34.703, 135.511, 34.712]:
        raise ValueError("Pass a town name as the fourth argument for another walking area")
    with write(target) as writer:
        render(writer, bounds, *read_features(xml), font_path, name)
