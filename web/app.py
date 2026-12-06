from __future__ import annotations

import csv
import itertools
import os
from collections import Counter, defaultdict
from datetime import datetime, timezone
from pathlib import Path

from flask import Flask, abort, jsonify, render_template, request


ROOT = Path(__file__).resolve().parents[1]
DEFAULT_STAGE3 = ROOT / "kaggle" / "stage3_results" / "stage3_output"


def read_csv(path: Path, *, encoding: str = "utf-8-sig") -> list[dict[str, str]]:
    with path.open("r", encoding=encoding, newline="") as source:
        return list(csv.DictReader(source))


def load_dataset(stage3_dir: Path) -> dict:
    temporal_rows = read_csv(ROOT / "data" / "processed" / "temporal" / "video_hashtag_time.csv", encoding="utf-8")
    cleaned_path = ROOT / "data" / "processed" / "cleaned_data.csv"
    video_fields = ["id", "createTime", "text", "webVideoUrl", "authorMeta/name", "playCount", "diggCount", "videoMeta/coverUrl"]
    videos = {}
    with cleaned_path.open("r", encoding="utf-8-sig", newline="") as source:
        reader = csv.DictReader(source)
        for row in reader:
            video_id = row.get("id", "")
            if video_id:
                videos[video_id] = {field: row.get(field, "") for field in video_fields}

    snapshots: dict[str, list[dict]] = defaultdict(list)
    hashtag_videos: dict[str, list[dict]] = defaultdict(list)
    for row in temporal_rows:
        video_id = row.get("video_id", "")
        tags = sorted(set(tag.strip() for tag in row.get("hashtags", "").split("|") if tag.strip()))
        if not video_id or not tags:
            continue
        created = datetime.fromtimestamp(int(row["create_time"]), tz=timezone.utc)
        month = created.strftime("%Y-%m")
        record = {
            "id": video_id,
            "month": month,
            "date": created.strftime("%Y-%m-%d %H:%M UTC"),
            "tags": tags,
        }
        snapshots[month].append(record)
        for tag in tags:
            hashtag_videos[tag].append(record)

    partitions: dict[str, dict[str, dict[str, int]]] = defaultdict(lambda: defaultdict(dict))
    partition_path = stage3_dir / "partitions.csv"
    for row in read_csv(partition_path):
        if row.get("method") != "leiden_multislice":
            continue
        month = row.get("snapshot", "")
        hashtag = row.get("hashtag", "")
        if hashtag:
            partitions[month][hashtag] = {
                "community": int(float(row.get("community", -1))),
                "dyn_id": int(float(row.get("dyn_id", -1))),
            }

    timeline_path = stage3_dir / "community_timeline.csv"
    timeline = [row for row in read_csv(timeline_path) if row.get("method") == "leiden_multislice"]
    events_path = stage3_dir / "events.csv"
    events = [row for row in read_csv(events_path) if row.get("method") == "leiden_multislice"]

    stage3_months = sorted(partitions)
    months = [month for month in stage3_months if month in snapshots]
    snapshots = {month: snapshots[month] for month in months}
    return {
        "snapshots": snapshots,
        "hashtag_videos": hashtag_videos,
        "videos": videos,
        "partitions": partitions,
        "timeline": timeline,
        "events": events,
        "months": months,
        "video_count": len(temporal_rows),
    }


def video_details(record: dict, dataset: dict) -> dict:
    metadata = dataset["videos"].get(record["id"], {})
    return {
        "id": record["id"],
        "date": record["date"],
        "hashtags": record["tags"],
        "caption": metadata.get("text", ""),
        "creator": metadata.get("authorMeta/name", ""),
        "url": metadata.get("webVideoUrl", ""),
        "cover": metadata.get("videoMeta/coverUrl", ""),
        "views": int(metadata.get("playCount") or 0),
        "likes": int(metadata.get("diggCount") or 0),
    }


def create_app(stage3_dir: Path | None = None) -> Flask:
    app = Flask(__name__)
    selected_stage3 = stage3_dir or Path(os.environ.get("STAGE3_DIR", DEFAULT_STAGE3))
    app.config["DATASET"] = load_dataset(selected_stage3)

    @app.get("/")
    def index():
        dataset = app.config["DATASET"]
        return render_template("index.html", months=dataset["months"])

    @app.get("/api/overview")
    def overview():
        dataset = app.config["DATASET"]
        month = request.args.get("month", dataset["months"][-1] if dataset["months"] else "")
        if month not in dataset["snapshots"]:
            abort(404, "Không có dữ liệu cho tháng này")

        records = dataset["snapshots"][month]
        frequencies = Counter(tag for record in records for tag in record["tags"])
        assignments = dataset["partitions"].get(month, {})
        selected_community = request.args.get("community", "all")
        available_communities = sorted({
            str(info["community"]) for tag, info in assignments.items()
            if info["community"] >= 0 and tag in frequencies
        }, key=lambda value: int(value))

        candidates = set(frequencies)
        if selected_community != "all":
            candidates = {
                tag for tag in candidates
                if str(assignments.get(tag, {}).get("community", -1)) == selected_community
            }

        # A bounded subgraph keeps the browser responsive while preserving the month's most-used hashtags.
        ranked_tags = sorted(candidates, key=lambda tag: (-frequencies[tag], tag))[:360]
        selected_tags = set(ranked_tags)
        edge_counts: Counter[tuple[str, str]] = Counter()
        for record in records:
            visible = [tag for tag in record["tags"] if tag in selected_tags]
            edge_counts.update(itertools.combinations(visible, 2))

        strengths: Counter[str] = Counter()
        ranked_edges = sorted(edge_counts.items(), key=lambda item: (-item[1], item[0]))[:1800]
        for (source, target), weight in ranked_edges:
            strengths[source] += weight
            strengths[target] += weight

        nodes = []
        for tag in ranked_tags:
            assignment = assignments.get(tag, {})
            nodes.append({
                "id": tag,
                "label": tag,
                "frequency": frequencies[tag],
                "community": assignment.get("community", -1),
                "dyn_id": assignment.get("dyn_id", -1),
                "strength": strengths[tag],
            })
        visible = {node["id"] for node in nodes}
        edges = [
            {"from": source, "to": target, "value": weight, "title": f"Cùng xuất hiện trong {weight} video"}
            for (source, target), weight in ranked_edges
            if source in visible and target in visible
        ]
        month_events = [
            {"event": event.get("event", ""), "size": int(float(event.get("size") or 0)),
             "top_hashtags": event.get("top_hashtags", ""), "dyn_id": event.get("dyn_id", "")}
            for event in dataset["events"] if event.get("snapshot") == month
            and event.get("event") in {"birth", "death", "merge", "split", "grow", "shrink"}
        ]
        return jsonify({
            "month": month,
            "video_count": len(records),
            "node_count": len(nodes),
            "edge_count": len(edges),
            "communities": available_communities,
            "selected_community": selected_community,
            "nodes": nodes,
            "edges": edges,
            "events": month_events,
            "truncated": len(candidates) > len(nodes),
        })

    @app.get("/api/hashtag/<path:hashtag>")
    def hashtag_detail(hashtag: str):
        dataset = app.config["DATASET"]
        if hashtag not in dataset["hashtag_videos"]:
            abort(404, "Không tìm thấy hashtag")
        month = request.args.get("month", "")
        month_records = [record for record in dataset["hashtag_videos"][hashtag]
                         if not month or record["month"] == month]
        cooccurrence: Counter[str] = Counter()
        for record in month_records:
            cooccurrence.update(tag for tag in record["tags"] if tag != hashtag)
        neighbors = [{"hashtag": tag, "videos": count} for tag, count in cooccurrence.most_common(12)]
        assignment = dataset["partitions"].get(month, {}).get(hashtag, {})
        videos = [video_details(record, dataset) for record in sorted(
            month_records, key=lambda record: record["date"], reverse=True)[:12]]
        dyn_id = assignment.get("dyn_id", -1)
        history = [
            {"month": row.get("snapshot", ""), "event": row.get("event", ""),
             "size": int(float(row.get("size") or 0)), "top_hashtags": row.get("top_hashtags", "")}
            for row in dataset["timeline"]
            if dyn_id >= 0 and int(float(row.get("dyn_id") or -1)) == dyn_id
        ]
        return jsonify({
            "hashtag": hashtag,
            "month": month,
            "video_count": len(month_records),
            "community": assignment.get("community", -1),
            "dyn_id": dyn_id,
            "history": history,
            "neighbors": neighbors,
            "videos": videos,
        })

    @app.get("/api/community/<int:community_id>")
    def community_detail(community_id: int):
        dataset = app.config["DATASET"]
        month = request.args.get("month", "")
        records = dataset["snapshots"].get(month)
        if records is None:
            abort(404, "Không có dữ liệu cho tháng này")
        assignments = dataset["partitions"].get(month, {})
        members = {tag for tag, info in assignments.items() if info["community"] == community_id}
        frequency = Counter(tag for record in records for tag in record["tags"] if tag in members)
        dyn_ids = {info["dyn_id"] for tag, info in assignments.items() if tag in members and info["dyn_id"] >= 0}
        history = [
            {"month": row.get("snapshot", ""), "event": row.get("event", ""),
             "size": int(float(row.get("size") or 0)), "top_hashtags": row.get("top_hashtags", "")}
            for row in dataset["timeline"]
            if row.get("dyn_id", "") not in {"", None}
            and int(float(row["dyn_id"])) in dyn_ids
        ]
        leaders = [{"hashtag": tag, "videos": count} for tag, count in frequency.most_common(16)]
        video_records = [record for record in records if members.intersection(record["tags"])]
        sample_videos = [video_details(record, dataset) for record in video_records[:8]]
        return jsonify({
            "community": community_id,
            "dyn_id": min(dyn_ids) if dyn_ids else -1,
            "month": month,
            "hashtag_count": len(members),
            "video_count": len(video_records),
            "top_hashtags": leaders,
            "sample_videos": sample_videos,
            "history": history,
        })

    @app.get("/api/evolution")
    def evolution():
        d = app.config["DATASET"]
        month = request.args.get("month", "")
        if month not in d["months"]: abort(404)
        i = d["months"].index(month)
        previous = request.args.get("previous") or (d["months"][i-1] if i else "")
        if previous and previous not in d["months"]: abort(404)
        def groups(m):
            out = defaultdict(set)
            for tag, info in d["partitions"].get(m, {}).items():
                if info["dyn_id"] >= 0: out[info["dyn_id"]].add(tag)
            return out
        before, after = groups(previous), groups(month)
        freq = Counter(t for r in d["snapshots"][month] for t in r["tags"])
        rows = []
        for k in before.keys() | after.keys():
            b, c = before.get(k,set()), after.get(k,set())
            rows.append(dict(dyn_id=k, before=len(b), size=len(c), delta=len(c)-len(b),
                percent=round(100*(len(c)-len(b))/len(b),1) if b else None,
                retained=len(b&c), added=len(c-b), removed=len(b-c),
                top=sorted(c,key=lambda t:(-freq[t],t))[:5],
                lifetime=sum(k in groups(m) for m in d["months"][:i+1])))
        rows.sort(key=lambda r:(-r["delta"],r["dyn_id"]))
        return jsonify(month=month, previous=previous, rows=rows,
            current_count=len(after), previous_count=len(before),
            video_count=len(d["snapshots"][month]), previous_videos=len(d["snapshots"].get(previous,[])))

    @app.get("/api/journey/<path:hashtag>")
    def journey(hashtag):
        d=app.config["DATASET"]
        return jsonify([dict(month=m, dyn_id=d["partitions"].get(m,{}).get(hashtag,{}).get("dyn_id",-1),
            videos=sum(hashtag in r["tags"] for r in d["snapshots"][m])) for m in d["months"]])

    @app.get("/api/dynamic/<int:dyn_id>")
    def dynamic(dyn_id):
        d=app.config["DATASET"]
        return jsonify([dict(month=m,size=sum(v["dyn_id"]==dyn_id for v in d["partitions"].get(m,{}).values())) for m in d["months"]])

    return app


app = create_app()


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=int(os.environ.get("PORT", "5000")), debug=False)