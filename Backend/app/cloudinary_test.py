import cloudinary
import cloudinary.uploader

cloudinary.config(
    cloud_name="dtvcpwuun",
    api_key="349193726312226",
    api_secret="bW8jO3_6B311aTmZyL1hiq4lnws",
    secure=True,
)

def main():
    try:
        res = cloudinary.uploader.upload(
            "https://res.cloudinary.com/demo/image/upload/getting-started/shoes.jpg",
            public_id="glbackend_test_upload",
            overwrite=True,
        )
        print("OK", res.get("secure_url"))
    except Exception as e:
        import traceback

        traceback.print_exc()
        print("ERROR", e)


if __name__ == "__main__":
    main()
