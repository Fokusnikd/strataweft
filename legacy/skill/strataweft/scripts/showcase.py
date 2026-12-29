"""Small controlled comparisons. Never alter the stored examples."""
from copy import deepcopy
from library_data import read

SAMPLES=("institute","permit","systems","cups17")


def example(name):
    if name=="cups17":
        from design import example as previous
        w,p=previous("procession16")
        p["knowledge"]=dict(version=1, eras={"foundry":{"use":["era.technological"]},
                                            "vigil":{"use":["era.medieval"]}},
                            cultures={"order":{"use":["culture.pilgrims"]}},
                            zones={"city":{"place":"sanctum","use":["myth.gift","belief.procession"]},
                                   "yard":{"place":"crypt","use":["belief.water"]}},
                            events={"breach":"flood"})
        return w,p
    if name not in SAMPLES:
        raise ValueError("unknown demonstration: "+name)
    sample=deepcopy(read("meridian"))
    w,p=sample["world"],sample["profile"]
    k=p["knowledge"]
    if name!="institute":
        k["zones"]["school"]["access"]="guarded"
    if name=="systems":
        k["eras"]["lens"]["use"]=["era.technological"]
    return w,p
