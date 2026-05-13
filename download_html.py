import urllib.request
import os

os.makedirs(r"D:\CODE\Project_2\stitch_html", exist_ok=True)

urls = {
    "chat.html": "https://contribution.usercontent.google.com/download?c=CgthaWRhX2NvZGVmeBJ7Eh1hcHBfY29tcGFuaW9uX2dlbmVyYXRlZF9maWxlcxpaCiVodG1sXzVlZmIzYWFkMmFjMjQxMmNhMjc5ZmU2MTcyYTFiMmE3EgsSBxDlv8narREYAZIBIwoKcHJvamVjdF9pZBIVQhMyNDczMzkxOTIwODczMTIzNDg3&filename=&opi=89354086",
    "dashboard.html": "https://contribution.usercontent.google.com/download?c=CgthaWRhX2NvZGVmeBJ7Eh1hcHBfY29tcGFuaW9uX2dlbmVyYXRlZF9maWxlcxpaCiVodG1sXzUzZDg3Yzc3OTYyYTQxYmRiNzVjMjY3YTMwYjkyMzNmEgsSBxDlv8narREYAZIBIwoKcHJvamVjdF9pZBIVQhMyNDczMzkxOTIwODczMTIzNDg3&filename=&opi=89354086",
    "profile.html": "https://contribution.usercontent.google.com/download?c=CgthaWRhX2NvZGVmeBJ7Eh1hcHBfY29tcGFuaW9uX2dlbmVyYXRlZF9maWxlcxpaCiVodG1sX2Y3ZTk3ZmJjMTIzNzQwYmU5NTc4OTQyNDE3ZDExYjJkEgsSBxDlv8narREYAZIBIwoKcHJvamVjdF9pZBIVQhMyNDczMzkxOTIwODczMTIzNDg3&filename=&opi=89354086",
    "home.html": "https://contribution.usercontent.google.com/download?c=CgthaWRhX2NvZGVmeBJ7Eh1hcHBfY29tcGFuaW9uX2dlbmVyYXRlZF9maWxlcxpaCiVodG1sXzYyMTUxOGNmYjVjNTRkNTc4OTgzYWEzNGI0MjUxYzg0EgsSBxDlv8narREYAZIBIwoKcHJvamVjdF9pZBIVQhMyNDczMzkxOTIwODczMTIzNDg3&filename=&opi=89354086"
}

for name, url in urls.items():
    path = os.path.join(r"D:\CODE\Project_2\stitch_html", name)
    try:
        urllib.request.urlretrieve(url, path)
        print(f"Downloaded {name}")
    except Exception as e:
        print(f"Failed to download {name}: {e}")
