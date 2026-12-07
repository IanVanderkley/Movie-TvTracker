
interface id {
    id:number
}

export default function CreateReview({id}:id) {

    function createReviewHandler() {
        alert("Created Review")
    }
    return(
        <div>
            <button onClick={createReviewHandler}>Create Review</button>
        </div>
    )
}