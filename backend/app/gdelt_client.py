import hashlib
import requests
import pandas as pd
import zipfile
import io
from app.config import GDELT_LAST_UPDATE_URL

"""
    GDELT_LAST_UPDATE_URL contains links to 3 resources (.gkg, .export, .news (I think?)), each one contains specific data. 
    We want to use the .gkg resources, which contains various data one recent articles(links, thems, ...), 
    but most importantly their average tone (usually from -10 for very negative to 10 to very positive).
"""

def get_latest_gkg_url():
    """
    The URL of the latest .gkg file, over HTTPS, and the MD5 GDELT publishes for it.
    Returns (url, md5), or (None, None) if the list has no .gkg file.
    """
    response = requests.get(GDELT_LAST_UPDATE_URL, timeout=30)
    response.raise_for_status()
    for line in response.text.strip().split("\n"):
        if ".gkg." in line:
            _size, md5, url = line.split(" ")[:3]
            # The list gives http:// links, which only redirect to https://.
            if url.startswith("http://"):
                url = "https://" + url[len("http://"):]
            return url, md5.lower()
    return None, None


def download_gkg_dataframe(url: str, md5: str | None = None) -> pd.DataFrame:
    response = requests.get(url, timeout=120)
    response.raise_for_status()
    if md5 and hashlib.md5(response.content).hexdigest() != md5:
        raise ValueError(f"MD5 mismatch for {url}, the download is corrupted or altered")
    with zipfile.ZipFile(io.BytesIO(response.content)) as z:
        filename = z.namelist()[0]
        with z.open(filename) as f:
            df = pd.read_csv(f, sep="\t", header=None, low_memory=False)
    return df