"""Checks that the JSON Schema gives the answer the conformance cases expect. Needs: pip install jsonschema pyyaml"""
import copy, json, pathlib, sys
import yaml
from jsonschema import Draft202012Validator

root = pathlib.Path(__file__).parent.parent
schema = json.loads((root / "spec/0.1/seed.schema.json").read_text())
Draft202012Validator.check_schema(schema)
check = Draft202012Validator(schema)
bad = 0
for case in json.loads((root / "test/conformance.json").read_text())["cases"]:
    data = yaml.safe_load((root / f"examples/{case['base']}.yaml").read_text())
    for path, value in case["patch"].items():
        node, keys = data, path.split(".")
        for k in keys[:-1]:
            node = node[int(k)] if isinstance(node, list) else node[k]
        last = int(keys[-1]) if isinstance(node, list) else keys[-1]
        if value is None:
            del node[last]
        else:
            node[last] = copy.deepcopy(value)
    if check.is_valid(data) != case["schema"]:
        bad += 1
        print("DISAGREES:", case["name"], [e.message for e in check.iter_errors(data)][:2])
print("schema agrees with every case" if not bad else f"{bad} disagreements")
sys.exit(bool(bad))
