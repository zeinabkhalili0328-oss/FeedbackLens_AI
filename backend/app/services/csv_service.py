import pandas as pd
from io import BytesIO


def validate_dataframe(df):
    """
    Validate feedback records from CSV or Excel.
    """

    if df.empty:
        raise ValueError("The uploaded file contains no feedback records.")

    df.columns = [str(column).strip().lower() for column in df.columns]

    if "content" not in df.columns:
        raise ValueError("The file must contain a 'content' column.")

    valid_feedback = []
    invalid_feedback = []

    total_rows = len(df)

    for index, row in df.iterrows():

        # Spreadsheet row number starts at 2 because row 1 contains headers.
        row_number = index + 2

        content_value = row.get("content")

        if pd.isna(content_value) or not str(content_value).strip():
            invalid_feedback.append({
                "row": row_number,
                "reason": "Feedback content cannot be empty."
            })
            continue

        content = str(content_value).strip()

        # Validate rating
        rating = row.get("rating")

        if pd.isna(rating):
            rating = None
        else:
            try:
                rating = float(rating)

                if rating < 0 or rating > 5:
                    raise ValueError()

                if rating.is_integer():
                    rating = int(rating)

            except (ValueError, TypeError):
                invalid_feedback.append({
                    "row": row_number,
                    "reason": "Rating must be a number between 0 and 5."
                })
                continue

        # Optional fields
        language = row.get("language")
        product_name = row.get("product_name")

        language = (
            None if pd.isna(language)
            else str(language).strip() or None
        )

        product_name = (
            None if pd.isna(product_name)
            else str(product_name).strip() or None
        )

        valid_feedback.append({
            "content": content,
            "rating": rating,
            "language": language,
            "product_name": product_name
        })

    return {
        "total_rows": total_rows,
        "valid_count": len(valid_feedback),
        "invalid_count": len(invalid_feedback),
        "valid_feedback": valid_feedback,
        "invalid_feedback": invalid_feedback
    }


def process_csv(file_content):
    """
    Read and validate a CSV file.
    """

    try:
        df = pd.read_csv(BytesIO(file_content))

    except Exception as error:
        raise ValueError(
            "Unable to read CSV file: " + str(error)
        )

    return validate_dataframe(df)


def process_excel(file_content):
    """
    Read and validate an Excel XLSX file.
    """

    try:
        df = pd.read_excel(
            BytesIO(file_content),
            engine="openpyxl"
        )

    except Exception as error:
        raise ValueError(
            "Unable to read Excel file: " + str(error)
        )

    return validate_dataframe(df)